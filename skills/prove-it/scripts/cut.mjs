#!/usr/bin/env node
// Cut a raw take into a proof video: start card, trimmed take, waits sped up with a caption, step captions, end card.
// Usage: node cut.mjs cut.json        Self-test: node cut.mjs --selftest
// Times in cut.json are milliseconds of the raw take. Same input, same frames: re-run it after every caption edit.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';

const WAIT_CAPTION = 'Fast-forwarding while the model thinks';

// Raw segments in order: [fromMs, toMs, speed].
export function segments({ from = 0, to, waits = [], speed = 4 }) {
  const segs = [];
  let cur = from;
  for (const [a, b] of [...waits].sort((x, y) => x[0] - y[0])) {
    if (a < cur || b > to) throw new Error(`wait ${a}-${b} is outside ${cur}-${to} or overlaps the previous one`);
    if (a > cur) segs.push([cur, a, 1]);
    segs.push([a, b, speed]);
    cur = b;
  }
  if (to > cur) segs.push([cur, to, 1]);
  return segs;
}

// Raw ms -> seconds in the cut (after the start card).
export function toCut(ms, segs, card) {
  let t = card;
  for (const [a, b, sp] of segs) {
    if (ms <= b) return t + (Math.max(ms, a) - a) / sp / 1000;
    t += (b - a) / sp / 1000;
  }
  return t;
}

const assTime = (s) => {
  const c = Math.round(s * 100);
  return `${Math.floor(c / 360000)}:${String(Math.floor(c / 6000) % 60).padStart(2, '0')}:${String(Math.floor(c / 100) % 60).padStart(2, '0')}.${String(c % 100).padStart(2, '0')}`;
};
const assText = (s) => s.replace(/[{}]/g, '').replace(/\n/g, '\\N');

export function captions(cfg, segs, total) {
  const [w, h] = cfg.size, card = cfg.cardSeconds;
  const ev = (a, b, style, text) => `Dialogue: 0,${assTime(a)},${assTime(b)},${style},,0,0,0,,${assText(text)}`;
  const lines = [ev(0, card, 'Card', cfg.startCard), ev(total - card, total, 'Card', cfg.endCard)];
  for (const [a, b, label] of cfg.waits) lines.push(ev(toCut(a, segs, card), toCut(b, segs, card), 'Wait', label || WAIT_CAPTION));
  const steps = [...cfg.steps].sort((x, y) => x[0] - y[0]);
  steps.forEach(([at, label], i) => {
    const end = i + 1 < steps.length ? steps[i + 1][0] : cfg.to;
    lines.push(ev(toCut(at, segs, card), toCut(end, segs, card), 'Step', label));
  });
  const fs = Math.round(h / 20);
  return `[Script Info]
ScriptType: v4.00+
PlayResX: ${w}
PlayResY: ${h}
WrapStyle: 0
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,OutlineColour,BackColour,Bold,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV
Style: Card,Helvetica,${Math.round(fs * 1.4)},&H00FFFFFF,&H00000000,&H00000000,1,1,0,0,5,80,80,0
Style: Step,Helvetica,${fs},&H00FFFFFF,&H00000000,&H33000000,1,3,12,0,8,40,40,24
Style: Wait,Helvetica,${fs},&H00FFFFFF,&H00000000,&H33000000,1,3,12,0,2,40,40,48
[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
${lines.join('\n')}
`;
}

function ffmpegPath() {
  if (process.env.FFMPEG) return process.env.FFMPEG;
  try { return execFileSync('brew', ['--prefix', 'ffmpeg-full']).toString().trim() + '/bin/ffmpeg'; } catch { return 'ffmpeg'; }
}

function probeMs(ffmpeg, file) {
  const probe = ffmpeg.replace(/ffmpeg$/, 'ffprobe');
  return Math.floor(Number(execFileSync(probe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString()) * 1000);
}

function cut(cfgPath) {
  const base = dirname(resolve(cfgPath));
  const cfg = { from: 0, speed: 4, cardSeconds: 3, size: [1440, 900], waits: [], steps: [], fps: 30,
    startCard: 'Proof', endCard: 'Waits sped up.', ...JSON.parse(readFileSync(cfgPath, 'utf8')) };
  const ffmpeg = ffmpegPath();
  if (!execFileSync(ffmpeg, ['-hide_banner', '-filters']).toString().match(/\bass\b/))
    throw new Error(`${ffmpeg} has no ass filter: brew install ffmpeg-full (macOS), a distro ffmpeg with libass (Linux), or set FFMPEG`);
  const raw = resolve(base, cfg.raw), out = resolve(base, cfg.out ?? 'proof.mp4'), ass = resolve(base, 'cut.ass');
  cfg.to ??= probeMs(ffmpeg, raw);
  const segs = segments(cfg);
  const total = toCut(cfg.to, segs, cfg.cardSeconds) + cfg.cardSeconds;
  writeFileSync(ass, captions(cfg, segs, total));

  const [w, h] = cfg.size, card = `color=c=0x101820:s=${w}x${h}:r=${cfg.fps}:d=${cfg.cardSeconds}`;
  const norm = `scale=${w}:${h},setsar=1,fps=${cfg.fps}`;
  const f = [`${card}[c0]`, `${card}[c1]`];
  segs.forEach(([a, b, sp], i) => f.push(`[0:v]trim=${a / 1000}:${b / 1000},setpts=(PTS-STARTPTS)/${sp},${norm}[s${i}]`));
  const ins = ['[c0]', ...segs.map((_, i) => `[s${i}]`), '[c1]'];
  f.push(`${ins.join('')}concat=n=${ins.length}:v=1,ass='${ass.replace(/'/g, "\\'")}',format=yuv420p[v]`);
  execFileSync(ffmpeg, ['-v', 'error', '-y', '-fflags', '+bitexact', '-i', raw, '-filter_complex', f.join(';'), '-map', '[v]',
    '-r', String(cfg.fps), '-c:v', 'libx264', '-crf', '23', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-flags:v', '+bitexact',
    '-an', '-movflags', '+faststart', out], { stdio: 'inherit' });
  console.log(JSON.stringify({ out, seconds: +total.toFixed(2), waitsInCut: cfg.waits.map(([a, b]) => [toCut(a, segs, cfg.cardSeconds), toCut(b, segs, cfg.cardSeconds)].map((x) => +x.toFixed(2))) }));
}

function selftest() {
  const eq = (a, b, m) => { if (Math.abs(a - b) > 1e-9) throw new Error(`${m}: ${a} != ${b}`); };
  const segs = segments({ from: 1000, to: 21000, waits: [[5000, 13000]], speed: 4 });
  if (JSON.stringify(segs) !== JSON.stringify([[1000, 5000, 1], [5000, 13000, 4], [13000, 21000, 1]])) throw new Error('segments');
  eq(toCut(1000, segs, 3), 3, 'start of take is after the card');
  eq(toCut(5000, segs, 3), 7, 'wait starts at 4 s of take');
  eq(toCut(9000, segs, 3), 8, 'halfway through the wait, at 4x');
  eq(toCut(13000, segs, 3), 9, 'wait ends 2 s later');
  eq(toCut(21000, segs, 3), 17, 'end of take');
  eq(toCut(500, segs, 3), 3, 'before the trim clamps to the start');
  let threw = false; try { segments({ from: 0, to: 10, waits: [[2, 6], [4, 8]] }); } catch { threw = true; }
  if (!threw) throw new Error('overlapping waits must throw');
  const ass = captions({ size: [1440, 900], cardSeconds: 3, startCard: 'A', endCard: 'B', to: 21000,
    waits: [[5000, 13000]], steps: [[1000, 'Add notes'], [13000, 'Delete one']] }, segs, 20);
  if (!ass.includes('Dialogue: 0,0:00:07.00,0:00:09.00,Wait,,0,0,0,,' + WAIT_CAPTION)) throw new Error('wait caption timing');
  if (!ass.includes('Dialogue: 0,0:00:09.00,0:00:17.00,Step,,0,0,0,,Delete one')) throw new Error('step caption timing');
  console.log('selftest ok');
}

if (process.argv[2] === '--selftest') selftest();
else if (process.argv[2]) cut(process.argv[2]);
else { console.error('usage: node cut.mjs cut.json | --selftest'); process.exit(2); }
