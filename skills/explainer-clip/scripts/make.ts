#!/usr/bin/env bun
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from "node:fs";
import { resolve, dirname, join, extname, basename } from "node:path";
import { homedir } from "node:os";
import { execFileSync, spawnSync } from "node:child_process";

const USAGE = "usage: bun make.ts <manifest.json> [--theme <name|theme.json>] [--stills 2,9] [--render]";
const SKILL = resolve(dirname(new URL(import.meta.url).pathname), "..");
const CACHE = resolve(process.env.EXPLAINER_CLIP_HOME || join(homedir(), ".cache/explainer-clip"));
const BS = join(CACHE, "bloodshot");
const fail = (m: string): never => { console.error("make: " + m); process.exit(1); };
const argv = process.argv.slice(2);
const opt = (n: string) => { const i = argv.indexOf(n); return i < 0 ? undefined : argv[i + 1]; };
if (!argv[0] || argv[0].startsWith("--")) fail(USAGE);
if (!existsSync(join(BS, "pkg"))) fail(`no Bloodshot in ${BS}; run ${join(SKILL, "scripts/setup.sh")} first`);
const manifestPath = resolve(argv[0]);
const M = JSON.parse(readFileSync(manifestPath, "utf8"));
const at = (p: string) => resolve(dirname(manifestPath), p);
const themeName = opt("--theme") ?? M.theme ?? "night";
const themeFile = typeof themeName !== "string" ? undefined
  : themeName.endsWith(".json") ? at(themeName) : join(SKILL, "themes", themeName + ".json");
const T = themeFile ? JSON.parse(readFileSync(themeFile, "utf8")) : themeName;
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

const squash = (s: string) => s.replace(/\s+/g, " ");
const committed = (file: string) => {
  const r = spawnSync("git", ["-C", dirname(file), "show", `HEAD:./${basename(file)}`], { encoding: "utf8", maxBuffer: 1 << 26 });
  if (r.status !== 0) fail(`not committed in git: ${file}`);
  return r.stdout;
};
const holds = (line: string, v: string) =>
  new RegExp(`(?<![\\d.,])${v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?!\\d|[.,]\\d)`).test(line);
function check(src: any, what: string) {
  if (!src) fail(`${what}: no source`);
  if (!squash(committed(at(src.file))).includes(squash(src.line))) fail(`${what}: line not in the committed ${src.file}: ${src.line}`);
  for (const v of src.values) if (!holds(src.line, v)) fail(`${what}: ${v} is not in the quoted line`);
}

const fonts = ["display", "body", "bold", "mono"].map((k, i) => {
  const from = join(CACHE, "fonts", T.fonts[k]);
  if (!existsSync(from)) fail(`font missing: ${from}; run scripts/setup.sh`);
  const to = `target/tpl/${slug}/${basename(from)}`;
  copyFileSync(from, join(BS, to));
  return { key: k, slot: 16 + i, path: to };
});

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const colour = (name: string, hex: string) => {
  const [r, g, b] = rgb(hex);
  return `priv fn ${name}(a: f32) -> ui.Color { ui.Color.srgb(${r}u8, ${g}u8, ${b}u8, a) }\n`;
};
const mix = (a: string, b: string, u: number) => "#" + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * u).toString(16).padStart(2, "0")).join("");
const C = T.colors;

const diagramTheme = (overview: boolean) => {
  const p = join(ART, overview ? "eel-overview.json" : "eel.json");
  const body = overview ? mix(C.surface, C.accent, 0.55) : mix(C.surface, C.accent, 0.07);
  writeFileSync(p, JSON.stringify({ themeVariables: {
    darkMode: String(T.dark), background: C.surface, primaryColor: body, primaryTextColor: C.text, textColor: C.text,
    primaryBorderColor: overview ? mix(C.accent, C.text, 0.35) : C.border, lineColor: overview ? C.accent : mix(C.accent, C.text, 0.15),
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

function raster(input: string, out: string, overview = false, scale = 3): string {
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
  const raw = raster(input, join(ART, key + ".raw.png"));
  const [w, h] = size(raw);
  const k = Math.min((maxW * 2) / w, (maxH * 2) / h);
  const out = join(ART, key + ".png");
  resize(raw, out, w * k, h * k);
  return { slot: texture(out), w: (w * k) / 2, h: (h * k) / 2 };
}

const q = (s: string) => /^[\x20-\x7e—·→…]*$/.test(s) ? quote(s) : fail(`unsupported character in: ${s}`);
const quote = (s: string) => JSON.stringify(s).replace(/\$/g, "$$$$");
const f = (n: number) => n.toFixed(5);
const ns = (s: number) => `${Math.round(s * 1e9)}u64`;

let clock = 0;
let body = "";
const beats: { name: string; at: number }[] = [];
let backdrop: number | undefined;
if (M.backdrop) {
  const raw = raster(M.backdrop, join(ART, "backdrop.raw.png"), true, 1);
  const out = join(ART, "backdrop.png");
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", raw, "-vf", "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080", out]);
  backdrop = texture(out);
}

M.scenes.forEach((s: any, n: number) => {
  const a = clock, b = clock + s.seconds, key = `k${n}`;
  clock = b;
  beats.push({ name: `${n}-${s.type}`, at: a });
  const when = `t, ${ns(a)}, ${ns(b)}`;
  const head = `${when}, faces, mut v, mut stage, "${key}"`;
  (s.sources ?? []).forEach((src: any, i: number) => check(src, `scene ${n} claim ${i}`));
  let code = "";
  const back = backdrop ? `backdrop(${when}, mut stage, ${backdrop}u32)\n` : "";
  if (s.type === "title") {
    code += back + `title_scene(${head}, ${q(M.name)}, ${q(M.tagline)}, ${q(s.kicker ?? "")})\n`;
    if (s.chips) {
      code += `let total: f32 = ${s.chips.map((c: string) => `chips_width(faces.body, ${q(c)}, 24.0)`).join(" + ")} + ${f(12 * (s.chips.length - 1))}\n`;
      code += `let x: f32 = 480.0 - total * 0.5\n`;
      s.chips.forEach((c: string, i: number) => {
        code += `x = x + chip(faces.body, mut v, mut stage, "${key}c${i}", ${q(c)}, x, 416.0, 24.0, 0.0, env(${when}, ${600 + i * 90}u64)) + 12.0\n`;
      });
    }
  } else if (s.type === "end") {
    code += back + `end_scene(${head}, ${q(M.name)}, ${q(M.install)}, ${q(M.url)}, ${q(s.also ?? "")})\n`;
  } else if (s.type === "diagram") {
    const src = at(s.image);
    const full = raster(s.image, join(ART, `${key}-full.png`), false, 1.6);
    const [w, h] = size(full);
    const mid = join(ART, `${key}-mid.png`);
    const midH = Math.min(h, 2400);
    resize(full, mid, (w * midH) / h, midH);
    const view = { x: 48, y: 138, w: 864, h: 374 };
    const overH = Math.round(view.h * 0.96 * 2), overW = Math.round((w * overH) / h);
    const over = join(ART, `${key}-over.png`);
    const overRaw = s.brighten_overview !== false && isSchema(src) ? raster(s.image, join(ART, `${key}-over.raw.png`), true, 1.6) : full;
    resize(overRaw, over, overW, overH);
    const slots = [texture(over), texture(mid), texture(full)];
    const dot = join(ART, "accent.png");
    execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-f", "lavfi", "-i", `color=c=0x${C.accent.slice(1)}:s=8x8`, "-frames:v", "1", dot]);
    const accent = texture(dot);
    let [fx, fy, fw, fh] = [0, 0, 1, 1];
    if (s.focus) [fx, fy, fw, fh] = s.focus;
    const fit = (bw: number, bh: number) => Math.min(view.w / bw, view.h / bh) * 0.95;
    const from = { cx: w / 2, cy: h / 2, s: fit(w, h) };
    const to = { cx: (fx + fw / 2) * w, cy: (fy + fh / 2) * h, s: fit(fw * w, fh * h) };
    const shot = (x: typeof from) => `Shot { cx: ${f(x.cx)}, cy: ${f(x.cy)}, s: ${f(x.s)} }`;
    const hold = 2.4, push = Math.max(2.0, s.seconds - hold - 1.8);
    code += `window(${head}, ${q(s.kicker)}, ${q(s.command)}, ${q(s.stat)})\n`;
    code += `let u = bloodshot.ease_at(bloodshot.Ease.CubicInOut, bloodshot.ramp(t, ${ns(a + hold)}, ${ns(push)}))\n`;
    code += `let cam = camera(${shot(from)}, ${shot(to)}, u)\n`;
    code += `let al = env(${when}, 200u64)\n`;
    code += `let view = ui.Rect.new(${f(view.x)}, ${f(view.y)}, ${f(view.w)}, ${f(view.h)})\n`;
    const midK = (midH / h), overK = overH / h;
    code += `let z = cam.s * 2.0\n`;
    code += `let to_mid = ui.clamp01((z - ${f(overK)}) / ${f(overK * 0.5)})\n`;
    code += `let to_full = ui.clamp01((z - ${f(midK * 0.7)}) / ${f(midK * 0.3)})\n`;
    code += `if to_mid < 1.0 { plate(mut stage, ${slots[0]}u32, cam, ${f(w)}, ${f(h)}, view, al) }\n`;
    code += `if to_mid > 0.0 && to_full < 1.0 { plate(mut stage, ${slots[1]}u32, cam, ${f(w)}, ${f(h)}, view, al * to_mid) }\n`;
    code += `if to_full > 0.0 { plate(mut stage, ${slots[2]}u32, cam, ${f(w)}, ${f(h)}, view, al * to_full) }\n`;
    if (s.focus) {
      code += `let mark = bloodshot.ramp(t, ${ns(a + 1.5)}, bloodshot.ms(400)) * (1.0 - bloodshot.ramp(t, ${ns(a + hold + push * 0.45)}, bloodshot.ms(500)))\n`;
      code += `outline(mut stage, ${accent}u32, cam, view, ${f(fx * w)}, ${f(fy * h)}, ${f(fw * w)}, ${f(fh * h)}, al * mark)\n`;
    }
  } else if (s.type === "snippet") {
    const per = s.seconds / s.items.length;
    let out = `heading(${head}, ${q(s.title)}, "")\n`;
    out += `let x: f32 = 48.0\n`;
    s.items.forEach((it: any, i: number) => {
      const from = a + i * per, to = from + per;
      const on = `bloodshot.ramp(t, ${ns(from)}, bloodshot.ms(250)) * (1.0 - bloodshot.ramp(t, ${ns(to - 0.25)}, bloodshot.ms(250)))`;
      const lit = i === 0 ? `1.0 - bloodshot.ramp(t, ${ns(to - 0.25)}, bloodshot.ms(250))` : i === s.items.length - 1 ? `bloodshot.ramp(t, ${ns(from)}, bloodshot.ms(250))` : on;
      out += `x = x + chip(faces.body, mut v, mut stage, "${key}t${i}", ${q(it.label)}, x, 102.0, 24.0, ${lit}, env(${when}, 100u64)) + 10.0\n`;
    });
    out += `code_panel(${head}, "")\n`;
    s.items.forEach((it: any, i: number) => {
      const from = a + i * per, to = from + per, k = `${key}i${i}`;
      const lines = readFileSync(at(it.file), "utf8").trimEnd().split("\n");
      const img = fitted(it.file, k, 390, 320);
      const longest = lines.reduce((x, y) => (y.length > x.length ? y : x), "");
      const lh = Math.min(26, 300 / lines.length);
      out += `if visible(t, ${ns(from)}, ${ns(to)}) {\n`;
      const w2 = `t, ${ns(from)}, ${ns(to)}, faces, mut v, mut stage`;
      out += `line(faces.bold, mut v, mut stage, "${k}n", ${q(basename(it.file))}, 62.0, 172.0, 24.0, 400.0, c_accent_text(env(t, ${ns(from)}, ${ns(to)}, 0u64)))\n`;
      out += `let size = fit(faces.mono, ${q(longest)}, ${f(Math.min(18, lh * 0.74))}, 400.0)\n`;
      lines.forEach((l, j) => { if (l.trim()) out += `code_line(${w2}, "${k}l${j}", ${q(l)}, ${f(208 + j * lh)}, size)\n`; });
      out += `result(t, ${ns(from)}, ${ns(to)}, mut stage, ${img.slot}u32, ${f(img.w)}, ${f(img.h)})\n}\n`;
    });
    code += out;
  } else if (s.type === "bars") {
    code += `heading(${head}, ${q(s.title)}, ${q(s.subtitle ?? "")})\n`;
    const rows = s.groups.flatMap((g: any) => g.rows);
    rows.forEach((r: any) => {
      check(r.source, `${s.title} / ${r.label}`);
      if (!r.source.values.some((v: string) => Number(v.replace(/,/g, "")) === r.value))
        fail(`${s.title} / ${r.label}: value ${r.value} is not one of its source values`);
    });
    const max = Math.max(...rows.map((r: any) => r.value));
    const labelled = s.groups.filter((g: any) => g.label).length;
    const avail = 484 - 142 - labelled * 40 - (s.groups.length - 1) * 12;
    const rowH = Math.min(56, avail / rows.length);
    const labelW = s.label_width ?? 190;
    let y = 140, i = 0;
    s.groups.forEach((g: any, gi: number) => {
      if (g.label) { code += `group_label(${when}, faces, mut v, mut stage, "${key}g${gi}", ${q(g.label)}, ${f(y)})\n`; y += 40; }
      g.rows.forEach((r: any) => {
        code += `bar(${when}, faces, mut v, mut stage, "${key}r${i++}", ${q(r.label)}, ${q(r.text)}, ${f(y)}, ${f(rowH - 10)}, ${f(labelW)}, ${f(r.value / max)}, ${r.highlight ? 0 : 1}u8)\n`;
        y += rowH;
      });
      y += 12;
    });
    code += `footnote(${head}, ${q(s.footnote)})\n`;
  } else fail(`unknown scene type ${s.type}`);
  body += `if visible(t, ${ns(a)}, ${ns(b)}) {\n${code}}\n`;
});

const src = `/// ${slug}: generated by explainer-clip's make.ts. Do not edit.
namespace bloodshot.${slug}

priv const RADIUS: f32 = ${f(T.radius)}
priv const GRID: f32 = ${f(T.grid ?? 0)}
priv const BACKDROP: f32 = ${f(T.backdrop)}
${colour("c_bg", C.bg)}${colour("c_surface", C.surface)}${colour("c_border", C.border)}${colour("c_text", C.text)}${colour("c_muted", C.muted)}${colour("c_accent", C.accent)}${colour("c_accent_text", C.accentText)}${colour("c_on_accent", C.onAccent)}${colour("c_other", C.other)}
priv fn c_clear() -> ui.Color { ui.Color.clear() }
priv fn c_chart(i: u8, a: f32) -> ui.Color { if i == 0u8 { c_accent(a) } else { c_other(a) } }

${readFileSync(join(SKILL, "scripts/scenes.blood"), "utf8")}
pub struct Clip { pub display: bloodshot.FaceTable, pub body: bloodshot.FaceTable, pub bold: bloodshot.FaceTable, pub mono: bloodshot.FaceTable }

impl bloodshot.Painter for Clip {
    fn draw(c: Clip, sample: bloodshot.Sample, mut stage: bloodshot.Stage, mut v: ui.View<bloodshot.PreviewMsg>) {
        let t = sample.t_ns
        let faces = Faces { display: c.display.clone(), body: c.body.clone(), bold: c.bold.clone(), mono: c.mono.clone() }
        let root_st = v.style(ui.Style { bg: .Some(c_bg(1.0)) })
        v.stack("root", ui.Box { style: root_st, w: ui.Sizing.Fill, h: ui.Sizing.Fill }) { mut v =>
            background(mut v)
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
    let seq = bloodshot.Seq.new()
${beats.map((b) => `    seq.seek(${ns(b.at)})\n    let _ = seq.beat("${b.name}")\n`).join("")}    seq.seek(${ns(clock)})
    bloodshot.Scene<Clip> {
        title: ${q(M.name)}, duration_ns: ${ns(clock)}, tl: seq.compile_timeline()?
        spec: bloodshot.CanvasSpec { shutter_samples: bloodshot.SubSamples(8u8), ..bloodshot.CanvasSpec.hd1080p60() }
        rig: Clip { ${fonts.map((x) => `${x.key}: face("${x.path}", ${x.slot}u8)?`).join(", ")} }
        auto_glide: true, audio: []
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
writeFileSync(join(BS, "src/examples/flagship", slug + ".blood"), src);
const prep = (performance.now() - t0) / 1000;

const run = (cmd: string, args: string[]) => {
  const start = performance.now();
  const r = spawnSync(cmd, args, { cwd: BS, encoding: "utf8", maxBuffer: 1 << 26 });
  return { code: r.status, out: (r.stdout ?? "") + (r.stderr ?? ""), s: (performance.now() - start) / 1000 };
};
const v = run("./scripts/bloodshot", ["verify", slug]);
console.log(v.out.split("\n").filter((l) => !l.startsWith("ok:")).slice(0, 30).join("\n"));
console.log(`prep ${prep.toFixed(1)} s, build+verify ${v.s.toFixed(1)} s, ${clock} s of film`);
if (!/CLEAN|FAILED/.test(v.out)) process.exit(1);
if (opt("--stills")) {
  const frames = opt("--stills")!.split(",").map((x) => `f${Math.round(Number(x) * 60)}`);
  const dir = `target/tpl/${slug}/stills`;
  const r = run(`./target/${slug}`, ["--stills", dir, "--at", frames.join(",")]);
  if (r.code) fail(r.out);
  mkdirSync(join(OUT, "stills"), { recursive: true });
  opt("--stills")!.split(",").forEach((x, i) => {
    const still = join(OUT, "stills", `${slug}-${x}s.png`);
    copyFileSync(join(BS, dir, frames[i] + ".png"), still);
    console.log(still);
  });
}
if (argv.includes("--render")) {
  if (v.code !== 0) fail("verifier failed; not rendering");
  const r = run("./scripts/bloodshot", ["render", slug, `target/tpl/${slug}/${slug}.mp4`]);
  if (r.code) fail(r.out.slice(-2000));
  copyFileSync(join(BS, `target/tpl/${slug}/${slug}.mp4`), join(OUT, slug + ".mp4"));
  console.log(`render ${r.s.toFixed(1)} s -> ${join(OUT, slug + ".mp4")}`);
}
if (v.code !== 0) fail("verifier failed");
