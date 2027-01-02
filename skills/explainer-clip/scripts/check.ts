#!/usr/bin/env bun
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { parseArgs } from "node:util";

const USAGE = `usage: bun check.ts sources <claims.json>
       bun check.ts film <film.mp4> [--size 1080x1920] [--max-still 3] [--voice]`;
const SIZES = ["1080x1920", "1080x1350"];
const PHONE_BYTES = 10_000_000;

function stop(message: string): never {
  console.error(`check: ${message}`);
  process.exit(2);
}

function run(cmd: string, args: string[]) {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 1 << 27 });
  if (r.error) stop(`cannot run ${cmd}: ${r.error.message}`);
  return r;
}

function must(cmd: string, args: string[]) {
  const r = run(cmd, args);
  if (r.status !== 0) stop(`${cmd} failed: ${r.stderr.trim().slice(-500)}`);
  return r.stdout;
}

const squash = (text: string) => text.replace(/\s+/g, " ").trim();
const numbers = (text: string) =>
  [...text.matchAll(/(?<![A-Za-z\d.])\d+(?:,\d{3})*(?:\.\d+)?/g)].map(([n]) => n);
const value = (n: string) => Number(n.replace(/,/g, ""));

function isRoundingOf(shown: string, source: number) {
  const places = shown.split(".")[1]?.length ?? 0;
  return [source, source / 1000].some((v) => Math.abs(Number(v.toFixed(places)) - value(shown)) < 1e-9);
}

type Claim = { shown: string; file: string; line: string };

function sources(path: string) {
  const claims: Claim[] = JSON.parse(readFileSync(path, "utf8"));
  if (!Array.isArray(claims) || !claims.length) stop(`${path}: expected a list of {shown, file, line}`);
  const problems: string[] = [];
  for (const [i, { shown, file, line }] of claims.entries()) {
    const fail = (why: string) => problems.push(`claim ${i} "${shown}": ${why}`);
    if (!shown || !file || !line) {
      fail("needs shown, file and line");
      continue;
    }
    const source = resolve(dirname(path), file);
    const committed = run("git", ["-C", dirname(source), "show", `HEAD:./${basename(source)}`]);
    if (committed.status !== 0) fail(`${file} is not committed`);
    else if (!committed.stdout.split("\n").some((l) => squash(l) === squash(line)))
      fail(`${file} has no committed line "${line}"`);
    const held = numbers(line).map(value);
    for (const n of numbers(shown)) if (!held.some((v) => isRoundingOf(n, v))) fail(`${n} is not on the quoted line`);
  }
  for (const p of problems) console.log(`FAIL ${p}`);
  if (!problems.length) console.log(`PASS ${claims.length} claims match committed lines`);
  return problems.length === 0;
}

function bloodshot() {
  const cache = process.env.EXPLAINER_CLIP_HOME || join(homedir(), ".cache/explainer-clip");
  const fetched = join(cache, "bloodshot/scripts/bloodshot");
  return process.env.BLOODSHOT || (existsSync(fetched) ? fetched : "bloodshot");
}

const frameName = (i: number) => `${String(i).padStart(6, "0")}.png`;

function joinSteps(work: string, count: number) {
  const around = 10;
  const dir = join(work, "join");
  mkdirSync(dir);
  for (let i = 0; i < 2 * (around + 1); i++) {
    const from = (count - around - 1 + i) % count;
    copyFileSync(join(work, frameName(from)), join(dir, frameName(i)));
  }
  const changed = must("ffmpeg", ["-v", "error", "-start_number", "0", "-i", join(dir, "%06d.png"), "-vf",
    "format=gray,tblend=all_mode=difference,lutyuv=y='if(gt(val,16),255,0)',signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-",
    "-f", "null", "-"]);
  const steps = [...changed.matchAll(/YAVG=([\d.]+)/g)].map((m) => Number(m[1]) / 255);
  const [seam] = steps.splice(around, 1);
  const sorted = steps.toSorted((a, b) => a - b);
  return { seam, median: sorted[Math.floor(sorted.length / 2)], largest: sorted.at(-1)! };
}

function bareSpans(work: string, fps: number) {
  const out = must("ffmpeg", ["-v", "error", "-start_number", "0", "-i", join(work, "%06d.png"), "-vf",
    "format=gray,sobel,lutyuv=y='if(gt(val,40),255,0)',signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-",
    "-f", "null", "-"]);
  const detail = [...out.matchAll(/YAVG=([\d.]+)/g)].map((m) => Number(m[1]));
  const usual = detail.toSorted((a, b) => a - b)[Math.floor(detail.length / 2)];
  const spans: { start_frame: number; end_frame: number }[] = [];
  let start = -1;
  [...detail, Infinity].forEach((d, i) => {
    const bare = d < 0.3 * usual;
    if (bare && start < 0) start = i;
    if (!bare && start >= 0) {
      if (i - start >= 0.2 * fps) spans.push({ start_frame: start, end_frame: i - 1 });
      start = -1;
    }
  });
  return spans;
}

function quietShare(wav: string) {
  const out = must("ffmpeg", ["-v", "error", "-i", wav, "-af",
    "aresample=48000,asetnsamples=4800,astats=metadata=1:reset=1,ametadata=print:key=lavfi.astats.Overall.RMS_level:file=-",
    "-f", "null", "-"]);
  const levels = [...out.matchAll(/RMS_level=(\S+)/g)].map((m) => (m[1] === "-inf" ? -Infinity : Number(m[1])));
  return levels.filter((level) => level < -50).length / levels.length;
}

function lookImages(work: string, fps: number, base: string) {
  const frames = ["-v", "error", "-y", "-start_number", "0", "-i", join(work, "%06d.png"), "-vf"];
  const sheets = `${base}.sheets`;
  rmSync(sheets, { recursive: true, force: true });
  mkdirSync(sheets);
  must("ffmpeg", [...frames, `select='not(mod(n,${Math.round(fps / 10)}))',scale=270:-2,tile=5x4`, "-fps_mode", "vfr",
    join(sheets, "%02d.png")]);
  const opening = `${base}.opening.png`;
  must("ffmpeg", [...frames, `select='lt(n,${Math.round(3 * fps)})*not(mod(n,${Math.round(fps / 2)}))',scale=360:-2,tile=3x2`,
    "-frames:v", "1", "-update", "1", opening]);
  return { sheets, opening };
}

function film(path: string, sizes: string[], maxStill: number, voice: boolean) {
  if (!existsSync(path)) stop(`no such file: ${path}`);
  let passed = true;
  const report = (ok: boolean, text: string) => {
    passed &&= ok;
    console.log(`${ok ? "PASS" : "FAIL"} ${text}`);
  };

  const probe = JSON.parse(must("ffprobe", ["-v", "error", "-show_streams", "-show_format", "-of", "json", path]));
  const video = probe.streams.find((s: any) => s.codec_type === "video") ?? stop(`${path}: no video stream`);
  const hasAudio = probe.streams.some((s: any) => s.codec_type === "audio");
  const size = `${video.width}x${video.height}`;
  const [num, den] = video.avg_frame_rate.split("/").map(Number);
  const fps = num / den;
  const seconds = Number(probe.format.duration);
  report(sizes.includes(size), `size ${size} (want ${sizes.join(" or ")})`);
  report(Math.abs(fps - 60) < 0.01, `frame rate ${+fps.toFixed(2)} (want 60)`);
  if (seconds < 20 || seconds > 45) console.log(`WARN length ${seconds.toFixed(1)} s (a short runs 20 to 45)`);
  else console.log(`PASS length ${seconds.toFixed(1)} s`);

  const base = path.replace(/\.[^.]+$/, "");
  const first = `${base}.first.png`;
  must("ffmpeg", ["-v", "error", "-y", "-i", path, "-frames:v", "1", "-update", "1", first]);

  const loops = video.width * 16 === video.height * 9;
  let look: ReturnType<typeof lookImages>;
  const work = mkdtempSync(join(tmpdir(), "film-check-"));
  try {
    must("ffmpeg", ["-v", "error", "-threads", "2", "-i", path, "-map", "0:v:0", "-vf", "scale=iw/2:-2:flags=area",
      "-fps_mode", "passthrough", "-start_number", "0", join(work, "%06d.png")]);
    const bare = bareSpans(work, fps);
    look = lookImages(work, fps, base);
    if (loops) {
      const count = readdirSync(work).length;
      const { seam, median, largest } = joinSteps(work, count);
      const share = (v: number) => `${(100 * v).toFixed(2)}%`;
      const jumps = seam > 1.5 * largest + 0.001;
      const stalls = median > 0.001 && seam < 0.2 * median;
      report(!jumps && !stalls, `loop picture: ${share(seam)} of pixels change across the join, ${share(median)} in a usual step beside it`
        + (jumps ? " (it jumps)" : stalls ? " (it stalls)" : ""));
      for (let i = 0; i < Math.min(60, count); i++) copyFileSync(join(work, frameName(i)), join(work, frameName(count + i)));
    }
    const args = ["qa", "--frames", work, "--fps", String(fps), "--max-flashes", "2", "--strict-small-patch", "--json"];
    if (hasAudio) {
      must("ffmpeg", ["-v", "error", "-i", path, "-map", "0:a:0", "-c:a", "pcm_s16le", join(work, "mix.wav")]);
      args.push("--audio", join(work, "mix.wav"), ...(loops ? ["--loop"] : []));
    }
    const qa = run(bloodshot(), args);
    const json = qa.stdout.split("\n").find((l) => l.startsWith("{"));
    if (!json) stop(`bloodshot qa gave no report: ${(qa.stdout + qa.stderr).trim().slice(-500)}`);
    const { picture, audio } = JSON.parse(json);

    const spans = (list: any[]) =>
      list.map((s) => `${(s.start_frame / fps).toFixed(1)}-${((s.end_frame + 1) / fps).toFixed(1)} s`).join(", ");
    report(picture.passed, picture.passed
      ? picture.peak_general_flashes_per_s > 2
        ? `flashes: no area large enough to count passes 2 in a second (smaller spots reach ${picture.peak_general_flashes_per_s})`
        : `flashes: at most ${picture.peak_general_flashes_per_s} in any second`
      : `flashes: more than 2 in a second at ${spans(picture.flash_spans)}`);
    report(!bare.length, bare.length ? `nearly empty screen at ${spans(bare)}` : "no nearly empty screen");
    report(picture.black_head_frames === 0, `black frames at the start: ${picture.black_head_frames}`);
    const stuck = picture.frozen_spans.filter((s: any) => s.frames / fps > maxStill);
    report(!stuck.length, stuck.length
      ? `nothing moves for over ${maxStill} s at ${spans(stuck)}`
      : `no frozen span over ${maxStill} s`);

    if (!hasAudio) console.log("WARN no sound track (want effects on key moments)");
    else {
      const lufs = audio.integrated_lufs;
      if (voice) report(Math.abs(lufs + 14) <= 0.5, `loudness ${lufs} LUFS (want -14)`);
      else {
        report(!(lufs > -13.5), `loudness ${lufs} LUFS (want -14 or quieter)`);
        const quiet = quietShare(join(work, "mix.wav"));
        const share = `quiet for ${Math.round(100 * quiet)}% of the film`;
        report(quiet >= 0.25, quiet >= 0.25
          ? `no background sound: ${share}`
          : `background sound: ${share} (want effects with silence between, no music or bed)`);
      }
      report(audio.true_peak_dbtp <= -1, `true peak ${audio.true_peak_dbtp} dBTP (want -1 or lower)`);
      if (loops) {
        const ends = [audio.sof.rms_dbfs, audio.eof.rms_dbfs].map((level) => level ?? -120);
        const meets = audio.checks.seam && (Math.max(...ends) < -50 || Math.abs(ends[0] - ends[1]) <= 6);
        report(meets, `loop sound: ${ends[0]} dBFS at the start, ${ends[1]} dBFS at the end${audio.checks.seam ? "" : ", and a step at the join"}`);
      }
      const flagged = Object.keys(audio.checks).filter((k) => !["lufs", "seam"].includes(k) && !audio.checks[k]);
      if (flagged.length) console.log(`WARN bloodshot audio checks to listen for: ${flagged.join(", ")}`);
    }
  } finally {
    rmSync(work, { recursive: true, force: true });
  }

  const copy = path.replace(/\.mp4$/, ".phone.mp4");
  const phone = [path, copy].find((p) => existsSync(p) && statSync(p).size < PHONE_BYTES);
  report(!!phone, phone ? `phone copy under 10 MB: ${phone}` : `no phone copy under 10 MB (write ${copy})`);
  console.log(`LOOK first frame, is it a complete picture: ${first}`);
  console.log(`LOOK every sheet, a frame each 0.1 s, for cut-off or overlapping text, blank or stuck frames, wrong names and numbers: ${look.sheets}/`);
  console.log(`LOOK fresh viewer, show only this: ${look.opening}`);
  return passed;
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { size: { type: "string" }, "max-still": { type: "string", default: "3" }, voice: { type: "boolean", default: false } },
});
const [command, target] = positionals;
if (!target || (command !== "sources" && command !== "film")) stop(USAGE);
const ok = command === "sources"
  ? sources(resolve(target))
  : film(resolve(target), values.size ? [values.size] : SIZES, Number(values["max-still"]), values.voice);
process.exit(ok ? 0 : 1);
