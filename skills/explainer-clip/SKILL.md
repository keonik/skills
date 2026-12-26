---
name: explainer-clip
description: Make a short branded motion-graphics clip that explains a project's committed numbers, diagrams or screenshots. Use when asked for an explainer, announcement or social clip of benchmark results, a schema or a feature. To prove a change works, use prove-it; to show a customer's journey, use product-demo.
---

# Explainer clip

A JSON manifest goes in; a silent 1080p60 MP4 comes out. [`scripts/make.ts`](scripts/make.ts) turns the manifest into a
[Bloodshot](https://github.com/anomalyco/bloodshot) film, runs Bloodshot's verifier and renders. A drawn clip is not
evidence that a product works: a recording of the real app is `prove-it` or `product-demo`.

Read `docs/agents/explainer-clip.md` (repo, then `~/.claude/docs/agents/`) for `Theme:` and `Clip dir:`; with none, use
`night` and `media/clip/`, and suggest `setup-project` once.

`<skill>` below is this skill's folder.

## Steps

1. **Set up once per machine.** `<skill>/scripts/setup.sh` puts Bloodshot (a pinned commit, with its own Blood 0.0.23) and
   the fonts in `~/.cache/explainer-clip` (`EXPLAINER_CLIP_HOME` moves it). It needs `bun`, `ffmpeg`, a C compiler and
   about 500 MB; the first film build takes longer than later ones. Tested on macOS arm64; for Linux, install what
   Bloodshot's `docs/setup.md` lists first. Done when it prints `ready`.

2. **Write the manifest** at `<Clip dir>/<name>.json`. Read [references/manifest.md](references/manifest.md) for the
   fields, and copy the nearer of [examples/bench-please.json](examples/bench-please.json) (numbers only) and
   [examples/eel.json](examples/eel.json) (every scene). Aim for 15 to 35 seconds: title, two or three scenes, end.

   **Every number on screen carries its committed source**: `{file, line, values}`, quoting the line that holds it.
   `make.ts` stops unless a bar's `value` and each entry of `values` are on that line in the file at `HEAD`. It doesn't
   read the words on screen (bar `text`, `stat`, titles, subtitles, footnotes, chips), so for each number there, give the
   scene a `sources` entry and check the unit and rounding yourself. A number with no committed source gets committed
   first, or stays off the clip; that includes a ratio or percentage you worked out from committed ones. Done when
   every number maps to a source.

3. **Look at stills**, one inside each scene (seconds from the start):

   ```sh
   bun <skill>/scripts/make.ts media/clip/demo.json --stills 2,7,12,16
   ```

   It builds, verifies and prints the still paths, under `out/` beside the manifest (which ignores itself in git). Open
   every still. Done when nothing is clipped, shrunk past reading, overlapping or wrong.

4. **Render** with `--render` in place of `--stills`. Done when the verifier says `CLEAN` and the MP4 path prints.

5. **Watch it** in real time, or pull frames around every scene change if you can't, and say which you did. Deliver the
   MP4, the manifest (the source to commit; the MP4 stays out of git), the verifier result and the rough spots that show
   in this clip.

**The verifier stays on.** A finding is fixed in the manifest, the theme or `scripts/scenes.blood`. `--no-verify` is never
passed: its findings are flashes, strobing and unreadable contrast that a viewer gets.

## Themes

`"theme"` in the manifest, or `--theme` to try one:

- `night` (default): Space Grotesk and JetBrains Mono, blue `#3b82f6` on near-black `#030712`.
- `paper`: Inter, the same blue on off-white.
- `terminal`: Geist and Geist Mono, a grid, square corners.

For a project's own colours, copy a file from [`themes/`](themes/) beside the manifest, edit it and name it
`"theme": "brand.json"`.

## Rough spots

- Text is ASCII plus `— · → …`; write `us` for `µs`.
- Scenes fade out then in, leaving a near-empty frame or two between them.
- Code in a snippet scene and text inside diagrams are small on a phone.
- Four bars or fewer leave the lower third empty.
- Diagram text is eel's own font, not the theme's.
- A snippet's result must be something eel draws; it takes no ready-made result image.
- A light theme needs a dark `accentText`, and fails the contrast check where a long footnote or label shrinks below
  24 pt. Shorten it.
- SVG input goes through `bunx @resvg/resvg-js-cli` and is untried; PNG works.
- No sound.
- Bloodshot is pre-1.0 and breaks between versions, so the pin in `setup.sh` moves only with a re-render of both examples.
