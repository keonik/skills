---
name: explainer-clip
description: Make a short voiceless motion-graphics film that shows what a product does, what it replaces and how it measures up, built as its own Bloodshot film with sourced numbers. Use for an explainer, announcement, launch or social short of a project or its benchmark results, or to fit a film to the user's recorded voice. To prove a change works, use prove-it; to show a customer's journey, use product-demo.
---

# Explainer clip

Each film is written from scratch, in [Bloodshot](https://github.com/anomalyco/bloodshot), around **one object and one
story**: a thing that stands for what the product does, survives every scene and changes as the story goes. There is no
template to fill.

Read `docs/agents/explainer-clip.md` (repo, then `~/.claude/docs/agents/`) for `Clip dir:`; with none, use
`media/clip/`. Films, figures and sound scripts are committed there; renders go in `out/` under it, which holds a
`.gitignore` of `*`. `<skill>` below is this skill's folder.

## Rules every film keeps

**Voice.** No synthetic voice, at any stage, placeholders included. The film makes complete sense with the sound off.
Under it goes a plain background bed of our own making, with effects on key moments only; no borrowed music. A voice is
one the user records, with no steady hum under it: [references/voice.md](references/voice.md).

**Story.**
- The first frame is a complete, clean picture, everything wholly in frame. It states something; it does not ask.
- Within 3 seconds the viewer has the product's name and what it does.
- Early on, name what it replaces, and show how it performs against it with checked numbers, including where it is worse.
  A well-known competitor stays in the comparison.
- Show a real use case, taken from the project's own material (README, docs, code), and say which job it is for rather
  than every job. When the project names none, leave it out of the film and say so in the report.
- End on how to install, or "Learn more on GitHub" with the repo link. The ending sends people to the repo, never to an article or write-up.

**Screen.** Viewers scan.
- One idea and one focus per scene, in few words. One thing moves at a time, and everything on screen stands still while
  a chart is read.
- Every moment has a headline or a complete picture. The headline swaps in place while the rest of the old scene is still
  up: never two drawn over each other, and never none.
- Words fade or move whole; a wipe never cuts through letters.
- An object that stays on screen keeps its labels through transitions. A label leaves together with the thing it names.
- All text is readable at phone size, on a small copy of an object too. Remove what is not, or make it larger.
- Each number appears once. A chart carries no small print under it.
- Calm pace: every scene moves on once read, so nothing sits as a static page. Transitions are short, and a list keeps its order.
- Bright text is flat and a little softer than white, with no strong glow.
- Mostly flat 2D graphics. 3D is for one or two big moments, 3 to 5 seconds each.

**Loop.** A short (9:16) ends where it began, so it replays without a seam.
- Once the end card has had its full reading time, what is not on the first frame fades out, what is on it fades in, and
  the camera and objects travel back to their first positions.
- The motion matches too: the step from the last frame to the first is the size of any other step. The first frame is
  shown once, so the last frame is the one just before it.
- The first frame is still the hook and the cover. Plan the opening and the ending together, before building.
- The sound loops: the same level and phase at both ends, with no fade to silence and no hit or tail cut at the join.

**Claims.**
- Every number on screen has a committed source. A ratio you worked out is committed before it is shown.
- A difference of about 4% or less is "about the same".
- A speed names the machine it was measured on, beside the speed: in the same frame, in every scene that shows one.
- CPU and memory results stay CPU and memory results; energy is claimed only when energy was measured.

**The maker decides** layout and style alone. The user sees a rough cut with sound before any final render, and nothing is
posted or uploaded without their yes.

## Steps

1. **Set up once per machine.** `<skill>/scripts/setup.sh` fetches Bloodshot at a pinned commit and checksummed fonts
   into `~/.cache/explainer-clip` (`EXPLAINER_CLIP_HOME` moves it). Done when it prints `ready`. Then read
   `bloodshot/skills/bloodshot/SKILL.md` in that folder: how to write, verify, render and check a film is there.

2. **Source the numbers.** Write `<name>.claims.json` beside the film, one entry for every number it will show:

   ```json
   [{ "shown": "18,240 jobs/s", "file": "../../README.md", "line": "| tinyq 0.4 | 18,240 | 3.1 ms |" }]
   ```

   `bun <skill>/scripts/check.ts sources <name>.claims.json` checks that each line is committed and holds each number
   shown (rounding and thousands allowed). The film shows numbers from this list only. Done when it passes and the list
   covers the comparison, losses included.

3. **Write the story**: the object, then one line per scene saying what it does and the few words on screen. For a short,
   20 to 45 seconds, with the last scene leading back into the first. Done when the rules above hold on paper.

4. **Build it**, reading [references/craft.md](references/craft.md) first. Go in this order, and fix before going on:
   one visible change drawn as before, contact and result; stills of every scene; a short range watched at full speed;
   a rough cut of the whole film with sound, shown to the user; the full render; the encoded file. When the user asked for
   a finished film and nobody can answer during the run, keep the rough cut, go on, and say it was not reviewed. Deliver 9:16 (1080x1920) for shorts and 4:5 (1080x1350) for LinkedIn, each laid out
   for its own frame, at 60 fps and -14 LUFS, plus a copy under 10 MB named `<film>.phone.mp4`.

5. **Check the encoded file**: `bun <skill>/scripts/check.ts film <film.mp4>`, on each size. Fix every `FAIL`, open the
   first frame it saves, then look at the stills at phone size and watch and listen in real time, a short twice in a row. Compare consecutive frames
   in each slow hold for shivering text ([references/craft.md](references/craft.md), Jitter). Done when it passes and
   you have looked; say plainly what you did not watch or hear.

6. **Hand over** the films, the source, the `check.ts film` output pasted as it printed, the claims that show the product losing, whether the project named a use case, and what is still weak.

**The verifier stays on.** `bloodshot verify` reaches `CLEAN` and `--no-verify` is never passed: fix the film.

A drawn film is not evidence that a product works: a recording of the real app is `prove-it` or `product-demo`.
