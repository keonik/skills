#!/usr/bin/env bun
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from "node:fs";
import { resolve, dirname, join, extname, basename } from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { CACHE, DEFAULT_VOICE, speak, seconds } from "./narrate.ts";

const USAGE = "usage: bun make.ts <manifest.json> [--theme <name|theme.json>] [--voice <name>] [--stills [2,9]] [--render]";
const SKILL = resolve(dirname(new URL(import.meta.url).pathname), "..");
const BS = join(CACHE, "bloodshot");
const fail = (m: string): never => { console.error("make: " + m); process.exit(1); };
const argv = process.argv.slice(2);
const opt = (n: string) => { const i = argv.indexOf(n); const v = argv[i + 1]; return i < 0 || v?.startsWith("--") ? undefined : v; };
if (!argv[0] || argv[0].startsWith("--")) fail(USAGE);
if (!existsSync(join(BS, "pkg"))) fail(`no Bloodshot in ${BS}; run ${join(SKILL, "scripts/setup.sh")} first`);
const manifestPath = resolve(argv[0]);
const M = JSON.parse(readFileSync(manifestPath, "utf8"));
const at = (p: string) => resolve(dirname(manifestPath), p);
const themeName = opt("--theme") ?? M.theme ?? "night";
const themeFile = typeof themeName !== "string" ? undefined
  : themeName.endsWith(".json") ? at(themeName) : join(SKILL, "themes", themeName + ".json");
const T = themeFile ? JSON.parse(readFileSync(themeFile, "utf8")) : themeName;
const voice: string = opt("--voice") ?? M.voice ?? DEFAULT_VOICE;
const slug = `${M.id}_${String(T.id).replace(/-/g, "_")}`;
if (!/^[a-z][a-z0-9_]*$/.test(slug)) fail(`manifest id and theme id must be lowercase letters, digits or _: ${slug}`);
const OUT = join(dirname(manifestPath), "out");
const ART = join(BS, "target/tpl", slug);
mkdirSync(ART, { recursive: true });
if (!existsSync(OUT)) {
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, ".gitignore"), "*\n");
}
const t0 = performance.now();

const PUSH = 1.1, LIFT = 0.9, MORPH = 1.1, MAX_WORDS = 6, FOREVER = 1e6;
const HEROES: Record<string, number> = { stack: 0, rings: 1, nodes: 2, eel: 3 };

const squash = (s: string) => s.replace(/\s+/g, " ");
const committed = (file: string) => {
  const r = spawnSync("git", ["-C", dirname(file), "show", `HEAD:./${basename(file)}`], { encoding: "utf8", maxBuffer: 1 << 26 });
  if (r.status !== 0) fail(`not committed in git: ${file}`);
  return r.stdout;
};
const holds = (line: string, v: string) =>
  new RegExp(`(?<![\\d.,])${v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?!\\d|[.,]\\d)`).test(line);
const plain = (v: string) => Number(v.replace(/,/g, ""));
function check(src: any, what: string): number[] {
  if (!src) fail(`${what}: no source`);
  if (!squash(committed(at(src.file))).includes(squash(src.line))) fail(`${what}: line not in the committed ${src.file}: ${src.line}`);
  for (const v of src.values) if (!holds(src.line, v)) fail(`${what}: ${v} is not in the quoted line`);
  return src.values.map(plain);
}
function numbersTraced(text: string, values: number[], what: string) {
  let rest = text;
  for (const known of [M.name, M.install, M.url]) if (known) rest = rest.split(known).join(" ");
  for (const [n] of rest.matchAll(/(?<![A-Za-z\d.])\d[\d,]*(?:\.\d+)?/g)) {
    const shown = plain(n.replace(/,$/, ""));
    const places = n.split(".")[1]?.length ?? 0;
    const rounds = (v: number) => Math.abs(Number(v.toFixed(places)) - shown) < 1e-9;
    if (!values.some((v) => rounds(v) || rounds(v / 1000))) fail(`${what}: ${n} has no source in this scene: "${text}"`);
  }
}

const q = (s: string) => /^[\x20-\x7e—·→…]*$/.test(s) ? JSON.stringify(s).replace(/\$/g, "$$$$") : fail(`unsupported character in: ${s}`);
const f = (n: number) => n.toFixed(5);
const ns = (s: number) => `${Math.max(0, Math.round(s * 1e9))}u64`;
const until = (s: number) => (s >= FOREVER ? "NEVER" : ns(s));
const frames = (s: number) => Math.round(s * 60) / 60;

const fonts = ["display", "body", "bold", "mono"].map((k, i) => {
  const from = join(CACHE, "fonts", T.fonts[k]);
  if (!existsSync(from)) fail(`font missing: ${from}; run scripts/setup.sh`);
  const to = `target/tpl/${slug}/${basename(from)}`;
  copyFileSync(from, join(BS, to));
  return { key: k, slot: 16 + i, path: to };
});

const C = T.colors;
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const colour = (name: string, hex: string) => {
  const [r, g, b] = rgb(hex);
  return `priv fn ${name}(a: f32) -> ui.Color { ui.Color.srgb(${r}u8, ${g}u8, ${b}u8, a) }\n`;
};
const mix = (a: string, b: string, u: number) => "#" + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * u).toString(16).padStart(2, "0")).join("");
const linear = (hex: string) => rgb(hex).map((v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });

const diagramTheme = (overview: boolean) => {
  const p = join(ART, overview ? "eel-overview.json" : "eel.json");
  const body = mix(C.surface, C.accent, overview ? 0.6 : 0.12);
  writeFileSync(p, JSON.stringify({ themeVariables: {
    darkMode: String(T.dark), background: C.surface, primaryColor: body, primaryTextColor: C.text, textColor: C.text,
    primaryBorderColor: mix(C.accent, C.text, overview ? 0.5 : 0.15), lineColor: mix(C.accent, C.text, 0.2),
    edgeLabelBackground: C.surface, attributeBackgroundColorOdd: body, attributeBackgroundColorEven: mix(body, C.accent, 0.08),
    accents: `${C.accent} ${mix(C.accent, C.text, 0.3)}`,
  } }));
  return p;
};

const EEL_INPUTS = [".mmd", ".sql", ".dbml", ".graphql", ".dot", ".gv"];
const isSchema = (p: string) => EEL_INPUTS.includes(extname(p)) || (!extname(p) && existsSync(p));
const size = (p: string): [number, number] => {
  const o = execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", p]);
  const [w, h] = o.toString().trim().split(",").map(Number);
  return [w, h];
};
const EEL = process.env.EEL ? [process.env.EEL] : Bun.which("eel") ? ["eel"] : ["bunx", "@keonik/eel"];
const resize = (from: string, to: string, w: number, h: number) =>
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", from, "-vf", `scale=${Math.round(w)}:${Math.round(h)}:flags=lanczos`, to]);

function raster(input: string, out: string, scale: number, overview = false): string {
  const src = at(input);
  if (isSchema(src)) execFileSync(EEL[0], [...EEL.slice(1), src, "--theme", diagramTheme(overview), "-o", out, "--scale", String(scale)], { stdio: "pipe" });
  else if (extname(src) === ".svg") execFileSync("bunx", ["@resvg/resvg-js-cli", "--fit-width", "3840", src, out], { stdio: "pipe" });
  else execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", src, "-frames:v", "1", out]);
  return out;
}

let slot = 0;
const images: string[] = [];
const texture = (path: string) => {
  images.push(`bloodshot.ImageSpec { slot: ${++slot}u32, path: "${path.slice(BS.length + 1)}" }`);
  if (slot > 32) fail("more than 32 images");
  return slot;
};
function fitted(input: string, key: string, maxW: number, maxH: number) {
  const raw = raster(input, join(ART, key + ".raw.png"), 3);
  const [w, h] = size(raw);
  const k = Math.min((maxW * 2) / w, (maxH * 2) / h);
  const out = join(ART, key + ".png");
  resize(raw, out, w * k, h * k);
  return { slot: texture(out), w: (w * k) / 2, h: (h * k) / 2 };
}

const VIEW = { x: 40, y: 122, w: 880, h: 396 };
type ShotAt = { cx: number; cy: number; s: number };
const plates = new Map<string, { w: number; h: number; slots: number[]; overK: number; midK: number }>();
function diagram(input: string) {
  let p = plates.get(input);
  if (p) return p;
  const key = `d${plates.size}`;
  const full = raster(input, join(ART, `${key}-full.png`), 1.6);
  const [w, h] = size(full);
  const midH = Math.min(h, 2400), overH = Math.min(h, Math.round(VIEW.h * 1.9));
  const mid = join(ART, `${key}-mid.png`), over = join(ART, `${key}-over.png`);
  resize(full, mid, (w * midH) / h, midH);
  const bright = isSchema(at(input)) ? raster(input, join(ART, `${key}-bright.png`), 1.6, true) : full;
  resize(bright, over, (w * overH) / h, overH);
  p = { w, h, slots: [texture(over), texture(mid), texture(full)], overK: overH / h, midK: midH / h };
  plates.set(input, p);
  return p;
}
const shotFor = (p: { w: number; h: number }, focus?: number[]): ShotAt => {
  const [x, y, w, h] = focus ?? [0, 0, 1, 1];
  return { cx: (x + w / 2) * p.w, cy: (y + h / 2) * p.h, s: Math.min(VIEW.w / (w * p.w), VIEW.h / (h * p.h)) * 0.95 };
};
const travel = (p: { w: number; h: number }, a: ShotAt, b: ShotAt) => Math.max(
  Math.abs(a.cx * a.s - b.cx * b.s), Math.abs(a.cy * a.s - b.cy * b.s),
  Math.abs((p.w - a.cx) * a.s - (p.w - b.cx) * b.s), Math.abs((p.h - a.cy) * a.s - (p.h - b.cy) * b.s));
const moveTime = (px: number) => (px < 2 ? 0 : Math.min(3.6, Math.max(1.3, (px * 1.5) / 1600)));
const shot = (x: ShotAt) => `Shot { cx: ${f(x.cx)}, cy: ${f(x.cy)}, s: ${f(x.s)} }`;

type Beat = { say: string; words: string[]; start: number; end: number; voiceAt: number; wordsAt: number; wav: string; move?: { from: ShotAt; to: ShotAt; dur: number }; show: string[]; raw: any };
type Scene = { raw: any; n: number; enter: "none" | "push" | "lift" | "morph"; enterFor: number; start: number; end: number; beats: Beat[]; values: number[] };

if (!M.scenes?.length) fail("manifest has no scenes");
const target: number = M.target_seconds ?? 45;
if (!(target > 0)) fail("target_seconds is a number of seconds above 0");
let pushes = 0;
const scenes: Scene[] = M.scenes.map((raw: any, n: number): Scene => {
  const what = `scene ${n} (${raw.type})`;
  if (!["title", "statement", "diagram", "snippet", "bars", "end"].includes(raw.type)) fail(`${what}: unknown type`);
  if (!raw.beats?.length) fail(`${what}: needs beats`);
  const prev = M.scenes[n - 1];
  const labels = (s: any) => s?.rows?.map((r: any) => r.label).join("|");
  const enter = n === 0 ? "none" : raw.type === "bars" && prev.type === "bars" && labels(raw) === labels(prev) ? "morph" : (pushes++ % 3 === 2 ? "lift" : "push");
  const values: number[] = (raw.sources ?? []).flatMap((s: any, i: number) => check(s, `${what} source ${i}`));
  for (const r of raw.rows ?? []) {
    const own = check(r.source, `${what} ${r.label}`);
    if (!own.includes(r.value)) fail(`${what} ${r.label}: value ${r.value} is not one of its source values`);
    values.push(...own);
  }
  for (const text of [...(raw.rows ?? []).map((r: any) => r.text), raw.title, raw.label, raw.kicker, ...(raw.chips ?? [])])
    if (text) numbersTraced(text, values, what);
  return { raw, n, enter, enterFor: enter === "push" ? PUSH : enter === "lift" ? LIFT : enter === "morph" ? MORPH : 0, start: 0, end: 0, beats: [], values };
});

const lines: string[] = M.scenes.flatMap((s: any, n: number) => (s.beats ?? []).map((b: any, j: number) => b.say || fail(`scene ${n} beat ${j}: needs "say"`)));
const spoken = speak(lines, voice);
const voiced = new Map(lines.map((line, i) => [line, spoken[i]]));
const narration: { at: number; wav: string; say: string }[] = [];
let clock = 0;
for (const sc of scenes) {
  sc.start = clock;
  const seen = new Set<string>();
  const anyShow = sc.raw.beats.some((b: any) => b.show);
  let cam = sc.raw.type === "diagram" ? shotFor(diagram(sc.raw.image), sc.raw.beats[0].focus) : undefined;
  for (const [j, b] of sc.raw.beats.entries()) {
    const what = `scene ${sc.n} beat ${j}`;
    const words: string[] = (b.words ?? "").split(/\s+/).filter(Boolean);
    const counted = words.filter((w) => w !== "·");
    if (counted.length > MAX_WORDS) fail(`${what}: ${counted.length} words on screen; split it (most is ${MAX_WORDS}): "${b.words}"`);
    numbersTraced(b.say, sc.values, what);
    numbersTraced(b.words ?? "", sc.values, what);
    const lead = j === 0 ? sc.enterFor : 0;
    const wav = voiced.get(b.say)!;
    const voiceAt = clock + lead * 0.5 + 0.2;
    const wordsAt = clock + lead * 0.15;
    const reading = counted.length ? 0.1 * (counted.length - 1) + 0.4 + counted.length / 2.5 + 0.8 : 0;
    const show: string[] = sc.raw.type !== "bars" ? [] : b.show ?? (!anyShow && j === 0 ? sc.raw.rows.map((r: any) => r.label) : []);
    if (j === sc.raw.beats.length - 1) for (const r of sc.raw.rows ?? []) if (!seen.has(r.label) && !show.includes(r.label)) show.push(r.label);
    const fresh = sc.enter === "morph" ? [] : show.filter((l) => !seen.has(l));
    show.forEach((l) => seen.add(l));
    let move: Beat["move"];
    if (cam) {
      const p = diagram(sc.raw.image), to = shotFor(p, b.focus);
      const dur = moveTime(travel(p, cam, to));
      if (dur) move = { from: cam, to, dur };
      cam = to;
    }
    let end = Math.max(voiceAt + seconds(wav) + 0.45, clock + lead + reading + fresh.length * 0.7 + 0.25, clock + lead + (move?.dur ?? 0) + 1.6);
    if (sc.n === scenes.length - 1 && j === sc.raw.beats.length - 1) end += 1.4;
    end = frames(end);
    sc.beats.push({ say: b.say, words, start: clock, end, voiceAt, wordsAt, wav, move, show: fresh.length ? fresh : [], raw: b });
    narration.push({ at: voiceAt, wav, say: b.say });
    clock = end;
  }
  sc.end = clock;
}
const total = clock;
if (total > target) {
  const longest = scenes.flatMap((s) => s.beats).sort((a, b) => b.end - b.start - (a.end - a.start)).slice(0, 3);
  console.warn(`make: WARNING narration runs ${total.toFixed(1)} s, ${(total - target).toFixed(1)} s past the ${target} s target. Cut lines; the longest beats:`);
  for (const b of longest) console.warn(`  ${(b.end - b.start).toFixed(1)} s  ${b.say}`);
}

let body = "";
const cuts: number[] = [];
const beats: { name: string; at: number }[] = [];
let uses3d = false;

function chunk(key: string, words: string[], a: number, b: number, o: { x?: number; cx?: number; y: number; size: number; max: number }) {
  if (!words.length) return "";
  const all = words.join(" ");
  let code = `let ${key}z = fit(faces.display, ${q(all)}, ${f(o.size)}, ${f(o.max)})\n`;
  code += o.cx === undefined ? `let ${key}x: f32 = ${f(o.x!)}\n` : `let ${key}x = ${f(o.cx)} - faces.display.advance(${q(all)}, ${key}z) * 0.5\n`;
  words.forEach((w, i) => {
    code += `${key}x = ${key}x + word(faces.display, mut v, mut stage, "${key}${i}", t, ${ns(a + i * 0.1)}, ${until(b)}, ${q(w)}, ${key}x, ${f(o.y)}, ${key}z, false)\n`;
  });
  return code;
}

scenes.forEach((sc, i) => {
  const s = sc.raw, n = sc.n, k = `s${n}`;
  const prev = scenes[i - 1], next = scenes[i + 1];
  const gone = !next ? FOREVER : next.enter === "morph" ? next.start : next.start + next.enterFor;
  const appear = sc.start - 0.35;
  const hero = s.type === "title" || s.type === "end";
  if (sc.start > 0) cuts.push(sc.start);
  if (next && next.enter !== "morph") cuts.push(gone);
  sc.beats.forEach((b, j) => beats.push({ name: `${n}-${s.type}-${j}`, at: b.start }));

  const spans = (opts: Parameters<typeof chunk>[3]) => sc.beats.map((b, j) => {
    const last = j === sc.beats.length - 1;
    const out = !last ? b.end : next?.enter === "morph" ? sc.end : FOREVER;
    return chunk(`${k}b${j}w`, b.words, b.wordsAt, out, opts);
  }).join("");

  const vertical = (e: Scene["enter"]) => e === "lift";
  let move = "";
  const inn = sc.enter === "push" || sc.enter === "lift";
  const out = next && (next.enter === "push" || next.enter === "lift");
  const ease = (from: number, dur: number) => `bloodshot.ease_at(bloodshot.Ease.Smoothstep, bloodshot.ramp(t, ${ns(from)}, ${ns(dur)}))`;
  move += `let inn: f32 = ${inn ? ease(sc.start, sc.enterFor) : "1.0"}\n`;
  move += `let out: f32 = ${out ? ease(next.start, next.enterFor) : "0.0"}\n`;
  const tx = [inn && !vertical(sc.enter) ? "960.0 * (1.0 - inn)" : "", out && !vertical(next.enter) ? "960.0 * out" : ""];
  const ty = [inn && vertical(sc.enter) ? "540.0 * (1.0 - inn)" : "", out && vertical(next.enter) ? "540.0 * out" : ""];
  const axis = ([plus, minus]: string[]) => `${plus || "0.0"}${minus ? ` - ${minus}` : ""}`;

  let code = "";
  if (s.type === "title") {
    if (s.kicker) code += `line(faces.bold, mut v, mut stage, "${k}k", ${q(s.kicker)}, 58.0, 108.0, 26.0, 470.0, c_accent_text(env(t, ${ns(appear)}, NEVER)))\n`;
    code += `line(faces.display, mut v, mut stage, "${k}n", ${q(M.name)}, 54.0, 150.0, 92.0, 500.0, c_text(1.0))\n`;
    code += `panel(mut v, "${k}r", 58.0, 292.0, 96.0 * bloodshot.ease_quint_out(bloodshot.ramp(t, ${ns(sc.start + 0.2)}, bloodshot.ms(800))) + 1.0, 6.0, 3.0, c_accent(1.0), c_clear())\n`;
    code += spans({ x: 58, y: 332, size: 46, max: 480 });
  } else if (s.type === "end") {
    code += `line(faces.display, mut v, mut stage, "${k}n", ${q(M.name)}, 54.0, 72.0, 80.0, 500.0, c_text(env(t, ${ns(appear)}, NEVER)))\n`;
    code += `let ${k}z = fit(faces.mono, ${q(M.install)}, 30.0, 450.0)\n`;
    code += `panel(mut v, "${k}p", 56.0, 204.0, faces.mono.advance(${q(M.install)}, ${k}z) + 56.0, 76.0, RADIUS, c_surface(env(t, ${ns(appear)}, NEVER)), c_accent(env(t, ${ns(appear)}, NEVER)))\n`;
    code += `put(faces.mono, mut v, mut stage, "${k}i", ${q(M.install)}, 84.0, 242.0 - ${k}z * 0.62, ${k}z, c_text(env(t, ${ns(appear)}, NEVER)))\n`;
    code += `line(faces.bold, mut v, mut stage, "${k}u", ${q(M.url)}, 58.0, 308.0, 30.0, 500.0, c_accent_text(env(t, ${ns(appear)}, NEVER)))\n`;
    code += spans({ x: 58, y: 396, size: 38, max: 480 });
  } else if (s.type === "statement") {
    code += spans({ cx: 480, y: s.chips ? 160 : 222, size: 76, max: 880 });
    if (s.chips) {
      code += `let ${k}t: f32 = ${s.chips.map((c: string) => `chips_width(faces.bold, ${q(c)}, 34.0)`).join(" + ")} + ${f(16 * (s.chips.length - 1))}\n`;
      code += `let ${k}x = 480.0 - ${k}t * 0.5\n`;
      s.chips.forEach((c: string, j: number) => {
        code += `${k}x = ${k}x + chip(faces.bold, mut v, mut stage, "${k}c${j}", t, ${ns(sc.beats[0].wordsAt + 0.3 + j * 0.16)}, ${q(c)}, ${k}x, 300.0, 34.0)\n`;
      });
    }
  } else if (s.type === "diagram") {
    const p = diagram(s.image);
    const moves = sc.beats.filter((b) => b.move);
    code += spans({ cx: 480, y: 44, size: 46, max: 880 });
    code += `panel(mut v, "${k}w", ${f(VIEW.x)}, ${f(VIEW.y)}, ${f(VIEW.w)}, ${f(VIEW.h)}, RADIUS, c_surface(1.0), c_border(1.0))\n`;
    code += `let cam = ${shot(shotFor(p, s.beats[0].focus))}\n`;
    for (const b of moves) {
      const from = b.start + (b === sc.beats[0] ? sc.enterFor : 0);
      code += `if t >= ${ns(from)} { cam = camera(${shot(b.move!.from)}, ${shot(b.move!.to)}, ${ease(from, b.move!.dur)}) }\n`;
    }
    code += `let view = ui.Rect.new(${f(VIEW.x + 4)}, ${f(VIEW.y + 4)}, ${f(VIEW.w - 8)}, ${f(VIEW.h - 8)})\n`;
    code += `let z = cam.s * 2.0\n`;
    code += `let to_mid = ui.clamp01((z - ${f(p.overK)}) / ${f(p.overK * 0.5)})\n`;
    code += `let to_full = ui.clamp01((z - ${f(p.midK * 0.7)}) / ${f(p.midK * 0.3)})\n`;
    code += `if to_mid < 1.0 { plate(mut stage, ${p.slots[0]}u32, cam, ${f(p.w)}, ${f(p.h)}, view, 1.0) }\n`;
    code += `if to_mid > 0.0 && to_full < 1.0 { plate(mut stage, ${p.slots[1]}u32, cam, ${f(p.w)}, ${f(p.h)}, view, to_mid) }\n`;
    code += `if to_full > 0.0 { plate(mut stage, ${p.slots[2]}u32, cam, ${f(p.w)}, ${f(p.h)}, view, to_full) }\n`;
  } else if (s.type === "snippet") {
    const lines = readFileSync(at(s.file), "utf8").trimEnd().split("\n");
    if (lines.length > 10) fail(`scene ${n}: ${s.file} has ${lines.length} lines; 10 is the most a phone can read`);
    const img = fitted(s.file, `${k}img`, 380, 340);
    const longest = lines.reduce((x, y) => (y.length > x.length ? y : x), "");
    const lh = Math.min(34, 330 / lines.length);
    code += `line(faces.bold, mut v, mut stage, "${k}l", ${q(s.label)}, 48.0, 24.0, 28.0, 600.0, c_accent_text(env(t, ${ns(appear)}, NEVER)))\n`;
    code += spans({ x: 48, y: 66, size: 46, max: 864 });
    code += `panel(mut v, "${k}c", 40.0, 140.0, 450.0, 376.0, RADIUS, c_surface(1.0), c_border(1.0))\n`;
    code += `panel(mut v, "${k}d", 506.0, 140.0, 414.0, 376.0, RADIUS, c_surface(1.0), c_accent(0.6))\n`;
    code += `let ${k}z = fit(faces.mono, ${q(longest)}, ${f(Math.min(23, lh * 0.72))}, 404.0)\n`;
    lines.forEach((l, j) => {
      const on = sc.start + j * 0.09;
      if (l.trim()) code += `line(faces.mono, mut v, mut stage, "${k}c${j}", ${q(l)}, 62.0 + rise(t, ${ns(on)}), ${f(164 + j * lh)}, ${k}z, 420.0, c_text(env(t, ${ns(on)}, NEVER)))\n`;
    });
    const pop = sc.start + sc.enterFor + 0.35;
    code += `let ${k}p = settle(t, ${ns(pop)})\n`;
    code += `stage.image(${img.slot}u32, ui.Rect.new(713.0 - ${f(img.w / 2)} * ${k}p, 328.0 - ${f(img.h / 2)} * ${k}p, ${f(img.w)} * ${k}p, ${f(img.h)} * ${k}p), env(t, ${ns(pop)}, NEVER))\n`;
  } else if (s.type === "bars") {
    const rows = s.rows;
    if (rows.length > 4) fail(`scene ${n}: ${rows.length} rows; split it (most is 4)`);
    const max = Math.max(...rows.map((r: any) => r.value));
    const step = Math.min(96, 340 / rows.length);
    const morphs = sc.enter === "morph";
    const before = morphs ? prev.raw.rows : undefined;
    const beforeMax = morphs ? Math.max(...before.map((r: any) => r.value)) : 1;
    const swap = (key: string, font: string, old: string | undefined, now: string, x: string, y: string, size: number, ink: string, a: number) => {
      if (!morphs || old === now) return `line(faces.${font}, mut v, mut stage, "${key}", ${q(now)}, ${x}, ${y}, ${f(size)}, 600.0, ${ink}(env(t, ${ns(a)}, NEVER)))\n`;
      return `line(faces.${font}, mut v, mut stage, "${key}o", ${q(old!)}, ${x}, ${y}, ${f(size)}, 600.0, ${ink}(1.0 - bloodshot.ramp(t, ${ns(sc.start)}, bloodshot.ms(300))))\n`
        + `line(faces.${font}, mut v, mut stage, "${key}", ${q(now)}, ${x}, ${y}, ${f(size)}, 600.0, ${ink}(env(t, ${ns(sc.start + 0.45)}, NEVER)))\n`;
    };
    code += swap(`${k}l`, "bold", prev?.raw.title, s.title, "48.0", "20.0", 30, "c_accent_text", appear);
    code += spans({ x: 48, y: 66, size: 52, max: 864 });
    code += `let ${k}m = ${morphs ? ease(sc.start, MORPH) : "1.0"}\n`;
    rows.forEach((r: any, j: number) => {
      const first = sc.beats.find((b) => b.show.includes(r.label));
      const shown = morphs ? sc.start - 1.5 : first ? (first === sc.beats[0] ? sc.start - 0.35 : first.start) : appear;
      const y = 168 + j * step;
      const from = morphs ? before[j].value / beforeMax : r.value / max;
      code += `let ${k}e${j} = bar(faces, mut v, mut stage, "${k}r${j}", t, ${ns(shown)}, ${q(r.label)}, ${f(y)}, ${f(step - 20)}, ${f(from)}, ${f(r.value / max)}, ${k}m, ${r.highlight ? "true" : "false"})\n`;
      code += swap(`${k}r${j}v`, "bold", before?.[j].text, r.text, `${k}e${j}`, f(y + (step - 20) / 2 - 22), 36, "c_text", shown + 0.5);
    });
  }

  if (hero && T.dark) {
    const kind = HEROES[s.hero ?? "stack"] ?? fail(`scene ${n}: hero is ${Object.keys(HEROES).join(", ")}`);
    if (next && (next.raw.type === "title" || next.raw.type === "end")) fail(`scene ${n}: two hero scenes in a row`);
    uses3d = true;
    const born = sc.start + sc.enterFor * 0.5;
    const away = out ? ease(next.start, next.enterFor) : "0.0";
    body = `if t >= ${ns(sc.start)} && t < ${until(gone)} {\nhero(r.props, mut stage, t, ${ns(born)}, ${kind}u8, ${away})\n}\n` + body;
  }

  body += `if t >= ${ns(sc.start)} && t < ${until(gone)} {\n${move}`;
  body += `stage.layer_begin(v, bloodshot.gpu.LayerTransform { tx: ${axis(tx)}, ty: ${axis(ty)} })\n`;
  body += `let moving = (inn < 1.0) || (out > 0.0)\nif moving { stage.bleed_begin(v) }\n`;
  if (!hero || !T.dark) body += `background(mut v, "${k}")\n`;
  body += code;
  body += `if moving { stage.bleed_end(v) }\nstage.layer_end(v)\n}\n`;
});

const env3 = linear(C.bg).map((c, i) => c + [0.0028, 0.0029, 0.0034][i]);
const source = `/// ${slug}: generated by explainer-clip's make.ts. Do not edit.
namespace bloodshot.${slug}

priv const RADIUS: f32 = ${f(T.radius)}
priv const GRID: f32 = ${f(T.grid ?? 0)}
priv const ENVIRONMENT: bloodshot.V3 = bloodshot.V3 { x: ${f(env3[0])}, y: ${f(env3[1])}, z: ${f(env3[2])} }
${colour("c_bg", C.bg)}${colour("c_surface", C.surface)}${colour("c_border", C.border)}${colour("c_text", C.text)}${colour("c_muted", C.muted)}${colour("c_accent", C.accent)}${colour("c_accent_text", C.accentText)}${colour("c_on_accent", C.onAccent)}${colour("c_other", C.other)}
priv fn c_clear() -> ui.Color { ui.Color.clear() }

${["scenes", "eel"].map((x) => readFileSync(join(SKILL, `scripts/${x}.blood`), "utf8")).join("\n")}
pub struct Clip { pub display: bloodshot.FaceTable, pub body: bloodshot.FaceTable, pub bold: bloodshot.FaceTable, pub mono: bloodshot.FaceTable, pub props: Props }

impl bloodshot.Painter for Clip {
    fn draw(r: Clip, sample: bloodshot.Sample, mut stage: bloodshot.Stage, mut v: ui.View<bloodshot.PreviewMsg>) {
        let t = sample.t_ns
        let faces = Faces { display: r.display.clone(), body: r.body.clone(), bold: r.bold.clone(), mono: r.mono.clone() }
        v.stack("root", ui.Box { w: ui.Sizing.Fill, h: ui.Sizing.Fill }) { mut v =>
${body}        }
    }
}

priv fn face(path: str, slot: u8) -> bloodshot.FaceTable needs { bloodshot.TextHost } fails { bloodshot.Error } {
    let ok = bloodshot.register_font_file(path, slot)
    match bloodshot.FaceTable.measure(slot) {
        Option.Some(table) => table,
        Option.None => fail bloodshot.err(bloodshot.ErrorKind.Host, "cannot load font \${path}")
    }
}

pub fn ${slug}_scene() -> bloodshot.Scene<Clip> needs { bloodshot.TextHost } fails { bloodshot.Error } {
    let g = bloodshot.Geometry3D {}
    let rig = Clip { ${fonts.map((x) => `${x.key}: face("${x.path}", ${x.slot}u8)?`).join(", ")}, props: props(mut g)? }
    let seq = bloodshot.Seq.new()
${beats.map((b) => `    seq.seek(${ns(b.at)})\n    let _ = seq.beat("${b.name}")\n`).join("")}    seq.seek(${ns(total)})
    bloodshot.Scene<Clip> {
        title: ${q(M.name)}, duration_ns: ${ns(total)}, tl: seq.compile_timeline()?
        spec: bloodshot.CanvasSpec { shutter_samples: bloodshot.SubSamples(1u8), ..bloodshot.CanvasSpec.hd1080p60() }
        rig: move rig, ${uses3d ? "geometry: move g, " : ""}
        cuts: [${cuts.map(ns).join(", ")}]
        audio: []
        fonts: [${fonts.map((x) => `bloodshot.FontSpec { slot: ${x.slot}u8, spec: "${x.path}" }`).join(", ")}]
        images: [${images.join(",\n")}]
    }
}

pub fn main() -> u8 {
    provide { bloodshot.FilmHost } {
        try { bloodshot.run_cli(${slug}_scene()?) } catch {
            e => { std.sys.Stdio.eprintln("${slug}: \${e.detail}"); 1u8 }
        }
    }
}
`;
writeFileSync(join(BS, "src/examples/flagship", slug + ".blood"), source);
const stamp = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${(s % 60).toFixed(1).padStart(4, "0")}`;
writeFileSync(join(OUT, slug + ".script.txt"), narration.map((x) => `${stamp(x.at)}  ${x.say}`).join("\n") + "\n");
const prep = (performance.now() - t0) / 1000;

const run = (cmd: string, args: string[]) => {
  const start = performance.now();
  const r = spawnSync(cmd, args, { cwd: BS, encoding: "utf8", maxBuffer: 1 << 26 });
  return { code: r.status, out: (r.stdout ?? "") + (r.stderr ?? ""), s: (performance.now() - start) / 1000 };
};
const v = run("./scripts/bloodshot", ["verify", slug]);
console.log(v.out.split("\n").filter((l) => !l.startsWith("ok:")).slice(0, 30).join("\n"));
console.log(`voice ${voice}, prep ${prep.toFixed(1)} s, build+verify ${v.s.toFixed(1)} s, ${total.toFixed(1)} s of film, ${beats.length} beats`);
if (!/CLEAN|FAILED/.test(v.out)) process.exit(1);
if (argv.includes("--stills")) {
  const settled = scenes.flatMap((s) => s.beats.map((b) => b.end - 0.35));
  const moving = scenes.filter((s) => s.enter !== "none").map((s) => s.start + s.enterFor / 2);
  const times = opt("--stills")?.split(",").map(Number) ?? [...settled, ...moving].sort((a, b) => a - b);
  const picks = times.map((x) => `f${Math.round(x * 60)}`);
  const dir = `target/tpl/${slug}/stills`;
  const r = run(`./target/${slug}`, ["--stills", dir, "--at", picks.join(",")]);
  if (r.code) fail(r.out);
  mkdirSync(join(OUT, "stills"), { recursive: true });
  times.forEach((x, i) => {
    const still = join(OUT, "stills", `${slug}-${x.toFixed(1).padStart(5, "0")}s.png`);
    copyFileSync(join(BS, dir, picks[i] + ".png"), still);
    console.log(still);
  });
}
if (argv.includes("--render")) {
  if (v.code !== 0) fail("verifier failed; not rendering");
  const silent = `target/tpl/${slug}/${slug}.mp4`;
  const r = run("./scripts/bloodshot", ["render", slug, silent]);
  if (r.code) fail(r.out.slice(-2000));
  const voices = narration.map((x, i) => `[${i + 1}:a]aresample=48000,adelay=${Math.round(x.at * 1000)}:all=1[a${i}]`);
  const film = join(OUT, slug + ".mp4");
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", join(BS, silent), ...narration.flatMap((x) => ["-i", x.wav]),
    "-filter_complex", `${voices.join(";")};${narration.map((_, i) => `[a${i}]`).join("")}amix=inputs=${narration.length}:normalize=0,loudnorm=I=-16:TP=-1.5,apad[a]`,
    "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", total.toFixed(3), "-movflags", "+faststart", film]);
  console.log(`render ${r.s.toFixed(1)} s -> ${film}`);
}
if (v.code !== 0) fail("verifier failed");
