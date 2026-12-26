#!/usr/bin/env bun
import { existsSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { homedir } from "node:os";
import { execFileSync } from "node:child_process";

export const CACHE = resolve(process.env.EXPLAINER_CLIP_HOME || join(homedir(), ".cache/explainer-clip"));
export const DEFAULT_VOICE = "af_heart";

export const seconds = (wav: string) =>
  Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", wav]).toString());

const wavFor = (text: string, voice: string) =>
  join(CACHE, "voice", createHash("sha256").update(`${voice}\n${text}`).digest("hex").slice(0, 20) + ".wav");

async function synthesize(lines: string[], voice: string) {
  mkdirSync(join(CACHE, "voice"), { recursive: true });
  if (voice.startsWith("say:")) {
    for (const text of lines) execFileSync("say", ["-v", voice.slice(4), "--data-format=LEI16@24000", "-o", wavFor(text, voice), "--", text]);
    return;
  }
  if (!existsSync(join(CACHE, "tts/node_modules/kokoro-js"))) throw new Error("no voice model; run scripts/setup.sh");
  const { KokoroTTS } = await import(createRequire(join(CACHE, "tts/package.json")).resolve("kokoro-js"));
  const engine = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: "q8", device: "cpu" });
  for (const text of lines) await (await engine.generate(text, { voice })).save(wavFor(text, voice));
}

export function speak(lines: string[], voice: string): string[] {
  mkdirSync(join(CACHE, "voice"), { recursive: true });
  const missing = lines.filter((text) => !existsSync(wavFor(text, voice)));
  if (missing.length)
    execFileSync(process.execPath, [import.meta.path, "--batch", JSON.stringify(missing), "--voice", voice], { stdio: ["ignore", "inherit", "inherit"] });
  return lines.map((text) => wavFor(text, voice));
}

if (import.meta.main) {
  const argv = process.argv.slice(2);
  const opt = (n: string) => { const i = argv.indexOf(n); return i < 0 ? undefined : argv[i + 1]; };
  const batch = opt("--batch");
  if (batch) await synthesize(JSON.parse(batch), opt("--voice") ?? DEFAULT_VOICE);
  else await samples(opt);
}

async function samples(opt: (n: string) => string | undefined) {
  const out = resolve(opt("--out") ?? "voice-samples");
  const voices = (opt("--voices") ?? "af_heart,af_bella,am_michael,bm_george").split(",");
  const line = opt("--text") ?? "Your schema goes in, and a diagram comes out. No browser, and no database.";
  mkdirSync(out, { recursive: true });
  const parts: string[] = [];
  for (const voice of voices) {
    const spoken = voice.replace("say:", "").split("_").pop()!;
    const part = join(out, voice.replace(":", "_") + ".wav");
    execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", speak([`This is ${spoken}. ${line}`], voice)[0], "-af", "apad=pad_dur=0.8", "-ar", "24000", "-ac", "1", part]);
    parts.push(part);
    console.log(part);
  }
  const all = join(out, "all.m4a");
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", ...parts.flatMap((p) => ["-i", p]), "-filter_complex", `concat=n=${parts.length}:v=0:a=1,loudnorm=I=-16:TP=-1.5`, "-ar", "48000", all]);
  console.log(all);
}
