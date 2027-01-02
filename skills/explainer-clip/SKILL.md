---
name: explainer-clip
description: Make or revise a short voiceless motion-graphics film that shows what a product does, what it replaces and how it measures up, built as its own Bloodshot film with sourced numbers. Use for an explainer, announcement, launch or social short of a project or its benchmark results, or to fit a film to the user's recorded voice. To prove a change works, use prove-it; to show a customer's journey, use product-demo.
---

# Explainer clip

Each film is written from scratch, in [Bloodshot](https://github.com/anomalyco/bloodshot), around **one object and one
story**: a thing that stands for what the product does, survives every scene and changes as the story goes. There is no
template to fill.

Read `docs/agents/explainer-clip.md` (repo, then `~/.claude/docs/agents/`) for `Clip dir:`; with none, use
`media/clip/`. Films, figures and sound scripts are committed there; renders go in `out/` under it, which holds a
`.gitignore` of `*`. `<skill>` below is this skill's folder.

## Rules every film keeps

**Sound.** No synthetic voice at any stage, placeholders included, and no music or background sound: short, gentle
effects on key moments, silence between. The film makes complete sense with the sound off. A voice is one the user
records: [references/voice.md](references/voice.md).

**Story.**
- The first frame is the cover: a complete, clean picture, everything wholly in frame, that gives someone scrolling a
  reason to stop. A claim, or a question about their own problem, beside names or logos they already know.
- Within 3 seconds the viewer has the product's name, what it does and why to care. Take it they have never heard of it:
  what it reads, replaces or plugs into comes early.
- Early on, name what it replaces, and show how it performs against it with checked numbers, including where it is worse.
  The comparison holds every alternative this viewer would weigh, the well-known one included, each one measured, and
  says when one is experimental or being retired. A rival few viewers know is described rather than named.
- Lead with what a user would notice, such as the wait; internals and build figures come later, if at all.
- Show it working in a real use case, plugged into what the viewer already has, taken from the project's own material
  (README, docs, code), and say which job it is for rather than every job. When the project names none, leave it out of
  the film and say so in the report.
- Words are few and plain, the way the user talks. Terms this viewer knows go unexplained.
- End on how to install it; links belong in the post's description. A comparison may add one line asking viewers to add
  or correct what is missing; the ending asks nothing else. The last card stays until read.

**Screen.** Viewers scan.
- One idea per scene: one short line and one large object; any further explanation is a short caption near the bottom.
  One thing moves at a time, and everything stands still while a chart is read.
- Every moment has a headline or a complete picture. The headline swaps in place while the rest of the old scene is still
  up: never two drawn over each other, and never none.
- Words fade or move whole; a wipe never cuts through letters.
- Everything is labelled when it first appears and keeps its label through transitions, so no shape has to be decoded.
  A label leaves together with the thing it names. The film's object is seen whole at least once.
- Motion is physically right: solid things do not pass through each other, and a tool turns the way it would. A detail
  that cannot stay steady while its object moves is removed.
- All text is readable at phone size, on a small copy of an object too. Remove what is not, or make it larger.
- A comparison reads without arithmetic: solid shapes side by side to one scale, every contender drawn and animated
  alike, no stripes or nesting. A ratio says what it is against, in words people say. A speed race fills every bar to
  100% at rates in the measured proportion, the slowest taking most of a 5 to 7 second scene, however instant that makes
  the fastest look.
- Each number appears once. A chart carries no small print under it.
- Calm pace and few scene changes: each scene is read, acts and rests on the result, and the camera does not zoom in, out
  and back on the same thing. Transitions are short, and a list keeps its order.
- Bright text is flat and a little softer than white, with no strong glow.
- Mostly flat 2D graphics. 3D is for one or two big moments, 3 to 5 seconds each.

**Loop.** A short (9:16) ends where it began, so it replays without a seam.
- Once the end card has had its full reading time, what is not on the first frame fades out, what is on it fades in, and
  the camera and objects travel back to their first positions.
- The motion matches too: the step from the last frame to the first is the size of any other step. The first frame is
  shown once, so the last frame is the one just before it.
- Plan the opening and the ending together, before building. No effect or tail is cut at the join.

**Claims.**
- Every number on screen has a committed source. A ratio you worked out is committed before it is shown.
- A difference of about 4% or less is "about the same".
- A speed names the machine it was measured on, beside the speed: in the same frame, in every scene that shows one.
- CPU and memory results stay CPU and memory results; energy is claimed only when energy was measured.

**The maker decides** layout and style alone. A new look is first tried on one short test shot, and a film the user
points to as the bar is watched and matched side by side. Nothing is posted or uploaded without their yes.

**The film travels with the question.** Every cut shown and every question about a film carries the film itself,
attached, as a copy that opens and plays on a phone. A file path or a local link is not the film.

## Steps

1. **Agree three lines**, before any film work: who it is for; what they use now; why they would switch. Check the third
   against what the current tool already does today: a thing they already have is no reason. Send the three lines and
   wait. Done when the user has agreed to them; until then nothing is set up, written or built.

2. **Set up once per machine.** `<skill>/scripts/setup.sh` fetches Bloodshot at a pinned commit and checksummed fonts
   into `~/.cache/explainer-clip` (`EXPLAINER_CLIP_HOME` moves it). Done when it prints `ready`. Then read
   `bloodshot/skills/bloodshot/SKILL.md` in that folder: how to write, verify, render and check a film is there.

3. **Source the numbers.** Write `<name>.claims.json` beside the film, one entry for every number it will show:

   ```json
   [{ "shown": "18,240 jobs/s", "file": "../../README.md", "line": "| tinyq 0.4 | 18,240 | 3.1 ms |" }]
   ```

   `bun <skill>/scripts/check.ts sources <name>.claims.json` checks that each line is committed and holds each number
   shown (rounding and thousands allowed). The film shows numbers from this list only. Done when it passes and the list
   covers the comparison, losses included.

4. **Write the story**: the object, then one line per scene saying what it does and the few words on screen. For a short,
   20 to 45 seconds, with the last scene leading back into the first. Done when the rules above hold on paper.

5. **Build it**, reading [references/craft.md](references/craft.md) first. Go in this order, and fix before going on:
   one visible change drawn as before, contact and result; stills of every scene; a short range watched at full speed;
   a rough cut of the whole film; step 6 on it; only then show it to the user; the full render; step 6 on each encoded
   file. When the user asked for a finished film and nobody can answer about the rough cut, go on, and say it was not
   reviewed. Deliver 9:16 (1080x1920) for shorts and 4:5 (1080x1350) for LinkedIn, each laid out for its own frame, at
   60 fps, plus a copy under 10 MB named `<film>.phone.mp4`.

6. **Check every cut before the user sees it**, rough or final, each size. All three:
   - **Script:** `bun <skill>/scripts/check.ts film <film.mp4>` (`--size 540x960` for a rough cut, `--voice` with a
     recorded voice). Fix every `FAIL`.
   - **Frame by frame:** open the first frame and every sheet in `<film>.sheets/`, and single consecutive frames at each
     transition and slow hold. Look for cut-off or overlapping text, blank or stuck frames, flicker, shivering text
     ([references/craft.md](references/craft.md), Jitter), wrong names, and numbers that differ from their source. Then
     watch and listen in real time, a short twice in a row.
   - **Fresh viewer:** a person or subagent given no context sees only the first 3 seconds (`<film>.opening.png`) and
     says what the film is about and whether they would go on. A wrong answer or a "no" means a new opening and a new
     viewer.

   Done when all three pass on this cut; say plainly what you did not watch or hear.

7. **Hand over** the films attached, the source, the `check.ts film` output pasted as it printed, what the fresh viewer
   said, the claims that show the product losing, whether the project named a use case, and what is still weak.

**The verifier stays on.** `bloodshot verify` reaches `CLEAN` and `--no-verify` is never passed: fix the film.

A drawn film is not evidence that a product works: a recording of the real app is `prove-it` or `product-demo`.
