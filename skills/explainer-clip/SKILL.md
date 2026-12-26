---
name: explainer-clip
description: Make a short narrated, branded motion-graphics clip that explains a project's committed numbers, diagrams or screenshots. Use when asked for an explainer, announcement or social clip of benchmark results, a schema or a feature. To prove a change works, use prove-it; to show a customer's journey, use product-demo.
---

# Explainer clip

A JSON manifest goes in; a narrated 1080p60 MP4 comes out. [`scripts/make.ts`](scripts/make.ts) speaks the script with a
local voice model, builds a [Bloodshot](https://github.com/anomalyco/bloodshot) film timed to it, runs Bloodshot's
verifier, renders and mixes the narration in. A drawn clip is not evidence that a product works: a recording of the real
app is `prove-it` or `product-demo`.

Read `docs/agents/explainer-clip.md` (repo, then `~/.claude/docs/agents/`) for `Theme:`, `Voice:` and `Clip dir:`; with
none, use `night`, `af_heart` and `media/clip/`, and suggest `setup-project` once.

`<skill>` below is this skill's folder.

## Steps

1. **Set up once per machine.** `<skill>/scripts/setup.sh` puts Bloodshot (a pinned commit, with its own Blood 0.0.23),
   the fonts and the voice model in `~/.cache/explainer-clip` (`EXPLAINER_CLIP_HOME` moves it). It needs `bun`, `ffmpeg`,
   a C compiler and about 1 GB. Tested on macOS arm64; for Linux, install what Bloodshot's `docs/setup.md` lists first.
   Done when it prints `ready`.

2. **Write the script first, then the screen.** The narration is the walkthrough: it says why each thing matters, the
   way you would talk a colleague through it. The screen supports it with one idea per beat and at most six words,
   which are a headline for the sentence being spoken and not a transcript of it.

   Shorts, X and LinkedIn want 30 to 60 seconds. `target_seconds` in the manifest defaults to 45, about 90 spoken
   words. When `make.ts` warns that the narration runs past it, cut lines and merge scenes until it stops. Leave the
   voice at its own speed and each beat its reading time.

3. **Write the manifest** at `<Clip dir>/<name>.json`. Read [references/manifest.md](references/manifest.md) for the
   fields, and copy the nearer of [examples/bench-please.json](examples/bench-please.json) (numbers) and
   [examples/eel.json](examples/eel.json) (diagram, snippets, numbers).

   **Every number carries its committed source**: `{file, line, values}`, quoting the line that holds it. `make.ts`
   stops unless each value is on that line in the file at `HEAD`, each bar's `value` is one of them, and every number
   written in digits in `say`, `words` or a label matches a value in its scene (rounding and thousands allowed, so
   `1,403` may read `1.4`). So write numbers as digits, and check the units yourself. Versions and test
   conditions are numbers too: a scene's `sources` list holds the ones that are not bars. A number with no committed source
   gets committed first, or stays off the clip; that includes a ratio or percentage you worked out. Done when every
   claim, spoken or shown, maps to a source.

4. **Look at stills.** `--stills` alone takes one at the end of every beat and one in the middle of every transition:

   ```sh
   bun <skill>/scripts/make.ts media/clip/demo.json --stills
   ```

   It builds, verifies and prints the paths, under `out/` beside the manifest (which ignores itself in git). Open every
   still. Done when each settled beat is one readable idea, with nothing clipped, overlapping or shrunk past reading,
   and each transition shows two scenes mid-push with neither half nearly empty.

5. **Render** with `--render` in place of `--stills`. Done when the verifier says `CLEAN` and the MP4 path prints. A
   minute or two of film takes about a minute to render.

6. **Watch and listen** in real time. If you can't, pull frames around the transitions, read
   `out/<id>_<theme>.script.txt` for the timings, and say you neither watched nor heard it. Deliver the MP4, the manifest
   (the source to commit; the MP4 stays out of git), the verifier result and the rough spots that show in this clip.

**The verifier stays on.** A finding is fixed in the manifest, the theme or `scripts/scenes.blood`. `--no-verify` is never
passed: its findings are flashes, strobing and unreadable contrast that a viewer gets.

## Voice

[Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache-2.0) runs locally, so its audio can go in a public post.
`"voice"` in the manifest or `--voice` picks one; `af_heart` is the default. When the owner hasn't chosen, give them
samples:

```sh
bun <skill>/scripts/narrate.ts --voices af_heart,af_bella,am_michael,bm_george --out media/clip/out/voice-samples
```

`say:<Name>` uses a macOS system voice instead. Apple's licence limits those to personal, non-commercial use, so it is
for drafts only.

## Themes

`"theme"` in the manifest, or `--theme` to try one:

- `night` (default): Space Grotesk and JetBrains Mono, blue `#3b82f6` on near-black `#030712`.
- `paper`: Inter, the same blue on off-white. Title and end cards are flat, with no 3D.
- `terminal`: Geist and Geist Mono, a grid, square corners.

For a project's own colours, copy a file from [`themes/`](themes/) beside the manifest, edit it and name it
`"theme": "brand.json"`.

## Rough spots

- On-screen text is ASCII plus `— · → …`; write `us` for `µs`. `say` takes any text.
- The voice misreads some names and symbols. Spell them in `say` the way they sound (`C sharp`, `cal dot com`).
- Numbers written as words are not checked.
- Text inside diagrams and code is small on a phone; let the narration and `words` carry the point.
- Diagram text is eel's own font, not the theme's.
- A snippet's result must be something eel draws; it takes no ready-made result image.
- 3D is on the title and end cards only, and is most of the render time.
- SVG input goes through `bunx @resvg/resvg-js-cli` and is untried; PNG works.
- Narration only: no music or sound effects.
- Bloodshot is pre-1.0 and breaks between versions, so the pin in `setup.sh` moves only with a re-render of both examples.
