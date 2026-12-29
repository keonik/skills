# Craft

Bloodshot's own skill covers Blood, cameras, spacing, sound mastering and QA. This is what it leaves to the film.

## Picture

- **One object, camera transitions.** The object stays in the world and the camera travels to the next part of the story.
  Swap the headline in place, in one frame or a few, while the rest of the old scene is still there: no frame shows two
  headlines over each other, none, or a bare picture.
- **The object stays itself.** It keeps its labels while it travels and shrinks. Where a label would be too small to read,
  draw the object larger or leave that copy out.
- **Weight.** Things fall, land, push and settle. A landing has a pose before it, the contact and the result.
- **Reading time.** After the last word of a line settles, hold at least `max(0.6, words / 3.5)` seconds, longer when two
  things are being compared. Keep the hold still and short, under 3 s;
  move on rather than add motion to fill it.
- **Comparisons to scale.** Where height, width or volume carries a number, measure it in the stills: perspective and top
  faces inflate a bar.
- **Losing numbers** get the same size, colour weight and hold as winning ones.
- **Phone.** Judge every still at about 400 px wide.
- **Each aspect has its own layout.** 4:5 moves and resizes things; it is never a crop of 9:16.

## Rough cut

`--size 540x960 --scale 1` (540x675 for 4:5) on the built film's `--render` keeps the layout at half size and takes
seconds. It carries the sound.

## Numbers in the film

Keep the values the film draws in one block of constants, written from `<name>.claims.json` or checked against it, so a
new measurement is one edit and bar sizes cannot drift from their labels.

## Flashes

At most 2 in any sliding second. Draw frames at full size and shrink them for the scan; a frame drawn small has
different edges and hides flicker. `check.ts film` does this on the decoded MP4. The usual causes are bright text rushing
past the camera, a hard cut between dark and light, and fine bright detail moving fast. Slow it, dim it, or move the
words out of the way before the camera dives.

## Jitter

Text and thin edges glide in fractions of a pixel. Snapped to whole pixels, each letter jumps at its own moment and a
slow camera drift shivers, which no still or contact sheet shows. The verifier reports it as `text_pixel_snap` and
`text_size_step`; fix it with `auto_glide: true` on the `Scene`, or `stage.glide_last(v)` after the node that moves.

A render script runs `bloodshot verify` first and stops unless it says `CLEAN`. Before showing a film, compare
neighbouring frames during each slow hold (`--stills` at consecutive frames, such as `f600,f601,f602`).

## Sound

Synthesise it from a script committed with the film, with cue times taken from the film's own constants. A low bed that
ducks before each key hit; an effect only where the picture has a moment that matters. Keep it nearly mono and give low
hits some overtones, so a phone speaker plays them. Master once to -14 LUFS with true peak under -1 dBTP.
Under a recorded voice there is no drone or held chord: only the effects.

## Loop

Drive the return from the film's clock so the camera, objects, drift and sound each arrive with the speed they leave
with. Sound built from whole cycles over the film's length meets itself; let a tail that runs past the end wrap onto the
start.

To check it, play the file twice (`ffplay -loop 2 film.mp4`) and look at the frames either side of the join.
`check.ts film` on a 9:16 film compares the last-to-first step with the steps around it, scans for flashes across the
join and compares the sound at both ends. It cannot hear a click or see that a slow move changes direction.

## Render and deliver

- Render stills and short ranges until they are right. A long 3D render goes in pieces (`--from f0 --to f600`) that are
  kept and joined without re-encoding, with the sound added once at the end.
- Scan the file you deliver, after encoding.
- Phone copy, when the film is 10 MB or more:

  ```sh
  ffmpeg -i film.mp4 -c:v libx264 -preset slow -crf 26 -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart film.phone.mp4
  ```

  Raise `-crf` until it fits.
