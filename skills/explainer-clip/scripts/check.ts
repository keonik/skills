#!/usr/bin/env bun
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { parseArgs } from "node:util";

const USAGE = `usage: bun check.ts sources <claims.json>
       bun check.ts film <film.mp4> [--size 1080x1920] [--max-still 3]`;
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

function film(path: string, sizes: string[], maxStill: number) {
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

  const first = path.replace(/\.[^.]+$/, "") + ".first.png";
  must("ffmpeg", ["-v", "error", "-y", "-i", path, "-frames:v", "1", "-update", "1", first]);

  const work = mkdtempSync(join(tmpdir(), "film-check-"));
  try {
    must("ffmpeg", ["-v", "error", "-threads", "2", "-i", path, "-map", "0:v:0", "-vf", "scale=iw/2:-2:flags=area",
      "-fps_mode", "passthrough", "-start_number", "0", join(work, "%06d.png")]);
    const args = ["qa", "--frames", work, "--fps", String(fps), "--max-flashes", "2", "--strict-small-patch", "--json"];
    if (hasAudio) {
      must("ffmpeg", ["-v", "error", "-i", path, "-map", "0:a:0", "-c:a", "pcm_s16le", join(work, "mix.wav")]);
      args.push("--audio", join(work, "mix.wav"));
    }
    const qa = run(bloodshot(), args);
    const json = qa.stdout.split("\n").find((l) => l.startsWith("{"));
    if (!json) stop(`bloodshot qa gave no report: ${(qa.stdout + qa.stderr).trim().slice(-500)}`);
    const { picture, audio } = JSON.parse(json);

    const spans = (list: any[]) =>
      list.map((s) => `${(s.start_frame / fps).toFixed(1)}-${((s.end_frame + 1) / fps).toFixed(1)} s`).join(", ");
    report(picture.passed, picture.passed
      ? `flashes: at most ${picture.peak_general_flashes_per_s} in any second`
      : `flashes: more than 2 in a second at ${spans(picture.flash_spans)}`);
    report(picture.black_head_frames === 0, `black frames at the start: ${picture.black_head_frames}`);
    const stuck = picture.frozen_spans.filter((s: any) => s.frames / fps > maxStill);
    report(!stuck.length, stuck.length
      ? `nothing moves for over ${maxStill} s at ${spans(stuck)}`
      : `no frozen span over ${maxStill} s`);

    if (!hasAudio) report(false, "no audio track (want our own background sound, no voice)");
    else {
      report(Math.abs(audio.integrated_lufs + 14) <= 0.5, `loudness ${audio.integrated_lufs} LUFS (want -14)`);
      report(audio.true_peak_dbtp <= -1, `true peak ${audio.true_peak_dbtp} dBTP (want -1 or lower)`);
      const flagged = Object.keys(audio.checks).filter((k) => k !== "lufs" && !audio.checks[k]);
      if (flagged.length) console.log(`WARN bloodshot audio checks to listen for: ${flagged.join(", ")}`);
    }
  } finally {
    rmSync(work, { recursive: true, force: true });
  }

  const copy = path.replace(/\.mp4$/, ".phone.mp4");
  const phone = [path, copy].find((p) => existsSync(p) && statSync(p).size < PHONE_BYTES);
  report(!!phone, phone ? `phone copy under 10 MB: ${phone}` : `no phone copy under 10 MB (write ${copy})`);
  console.log(`LOOK first frame, is it a complete picture: ${first}`);
  return passed;
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { size: { type: "string" }, "max-still": { type: "string", default: "3" } },
});
const [command, target] = positionals;
if (!target || (command !== "sources" && command !== "film")) stop(USAGE);
const ok = command === "sources"
  ? sources(resolve(target))
  : film(resolve(target), values.size ? [values.size] : SIZES, Number(values["max-still"]));
process.exit(ok ? 0 : 1);
