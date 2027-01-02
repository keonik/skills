import { beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { existsSync, mkdtempSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const script = join(import.meta.dir, "check.ts");
const dir = mkdtempSync(join(tmpdir(), "check-test-"));
const sh = (cmd: string, args: string[]) => {
  const r = spawnSync(cmd, args, { cwd: dir, encoding: "utf8" });
  return { code: r.status, out: (r.stdout ?? "") + (r.stderr ?? "") };
};
const check = (...args: string[]) => sh("bun", [script, ...args]);
setDefaultTimeout(180_000);

describe("sources", () => {
  const line = "| tinyq 0.4 | 18,240 | 3.1 ms |";
  const claims = (list: object[]) => writeFileSync(join(dir, "claims.json"), JSON.stringify(list));

  beforeAll(() => {
    writeFileSync(join(dir, "results.md"), `# Results\n\n${line}\n`);
    sh("git", ["init", "-q"]);
    sh("git", ["add", "results.md"]);
    sh("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-qm", "results"]);
  });

  test("passes numbers that are, or round to, numbers on a committed line", () => {
    claims([{ shown: "18k jobs/s, 3 ms", file: "results.md", line }]);
    expect(check("sources", "claims.json")).toMatchObject({ code: 0 });
  });

  test("fails a number the line does not hold", () => {
    claims([{ shown: "24,900 jobs/s", file: "results.md", line }]);
    const r = check("sources", "claims.json");
    expect(r.code).toBe(1);
    expect(r.out).toContain("24,900 is not on the quoted line");
  });

  test("fails a line that is only part of a committed line, or not committed", () => {
    claims([
      { shown: "18", file: "results.md", line: "| tinyq 0.4 | 18" },
      { shown: "1", file: "uncommitted.md", line: "1" },
    ]);
    const r = check("sources", "claims.json");
    expect(r.code).toBe(1);
    expect(r.out).toContain("no committed line");
    expect(r.out).toContain("uncommitted.md is not committed");
  });
});

const cache = process.env.EXPLAINER_CLIP_HOME || join(homedir(), ".cache/explainer-clip");
const hasBloodshot =
  !!process.env.BLOODSHOT || existsSync(join(cache, "bloodshot/scripts/bloodshot")) || !!Bun.which("bloodshot");

describe.skipIf(!hasBloodshot || !Bun.which("ffmpeg"))("film", () => {
  const encode = (name: string, picture: string, sound: string | null) =>
    sh("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", picture,
      ...(sound ? ["-f", "lavfi", "-i", sound] : []),
      "-c:v", "libx264", "-preset", "ultrafast", "-crf", "35", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", name]);
  const bed = "sine=f=220:r=48000:d=4,volume=5dB";
  const effects = "aevalsrc='0.2*sin(2*PI*440*t)*lt(mod(t+0.5,1),0.15)':s=48000:d=4";
  const cutAtJoin = "aevalsrc='0.2*sin(2*PI*440*t)*lt(mod(t,1),0.15)':s=48000:d=4";
  const orbit = (period: number) => "color=0x202830:s=1080x1920:r=60:d=4[bg];color=white:s=400x400:r=60:d=4[box];"
    + `[bg][box]overlay=x='340+300*sin(2*PI*n/${period})':y='760+300*cos(2*PI*n/${period})'`;

  test("passes a looping vertical 60 fps film at -14 LUFS and saves its first frame", () => {
    encode("good.mp4", orbit(240), effects);
    const r = check("film", "good.mp4");
    expect(r.out).not.toContain("FAIL");
    expect(r.code).toBe(0);
    for (const look of ["good.first.png", "good.opening.png", "good.sheets/01.png"])
      expect(existsSync(join(dir, look))).toBe(true);
  });

  test("fails a background sound bed, unless it is the recorded voice", () => {
    encode("bed.mp4", orbit(240), bed);
    const r = check("film", "bed.mp4");
    expect(r.code).toBe(1);
    expect(r.out).toContain("FAIL background sound");
    expect(check("film", "bed.mp4", "--voice")).toMatchObject({ code: 0 });
  });

  test("fails a short that jumps back to its start with a sound cut at the join", () => {
    encode("jump.mp4", orbit(480), cutAtJoin);
    const r = check("film", "jump.mp4");
    expect(r.code).toBe(1);
    expect(r.out).toContain("(it jumps)");
    expect(r.out).toContain("FAIL loop sound");
  });

  test("fails a short that repeats its first frame at the end", () => {
    encode("stall.mp4", orbit(239), bed);
    const r = check("film", "stall.mp4");
    expect(r.code).toBe(1);
    expect(r.out).toContain("(it stalls)");
  });

  test("fails a flashing, landscape, silent film", () => {
    encode("flash.mp4", "color=black:s=640x360:r=60:d=3,geq=lum='if(lt(mod(N,8),4),16,235)':cb=128:cr=128", null);
    const r = check("film", "flash.mp4");
    expect(r.code).toBe(1);
    expect(r.out).toContain("FAIL size 640x360");
    expect(r.out).toContain("FAIL flashes");
    expect(r.out).toContain("WARN no sound track");
  });

  test("fails a film that goes nearly empty between scenes", () => {
    encode("gap.mp4", "testsrc2=s=1080x1350:r=60:d=4,drawbox=color=black:t=fill:enable='between(t,1.5,2.1)'", bed);
    const r = check("film", "gap.mp4");
    expect(r.code).toBe(1);
    expect(r.out).toContain("FAIL nearly empty screen at 1.5-2.1 s");
  });

  test("fails a picture that stops moving and starts black", () => {
    encode("still.mp4", "color=black:s=1080x1350:r=60:d=4", bed);
    const r = check("film", "still.mp4");
    expect(r.code).toBe(1);
    expect(r.out).toContain("FAIL nothing moves for over 3 s");
    expect(r.out).toContain("FAIL black frames at the start");
  });
});
