# Browser recordings

## Record

Reuse the repo's e2e setup (its Playwright config, base-URL and model env vars) and the real spec for the feature.
Generate a throwaway demo copy of the spec (e.g. `zz-demo-<name>.spec.ts`) and delete it after; the committed spec stays
clean. The demo copy adds:

- the viewport and video size, set together; without `size` the output is 800×450:
  ```ts
  browser.newContext({ viewport: { width: 1440, height: 900 },
    recordVideo: { dir, size: { width: 1440, height: 900 } } })
  ```
- a visible cursor, since plain `recordVideo` draws none: `page.addInitScript` that appends a dot following
  `mousemove`;
- human typing: `locator.pressSequentially(text, { delay: 35 })`;
- a `page.waitForTimeout(1200)` beat after each click;
- a `marks.json` of `[startMs, endMs, label]` around every slow wait, measured from when recording began, for the cut.

On Playwright versions with `page.screencast`, prefer it: `recordVideo` delivers about 27 real fps whatever is asked,
while `page.screencast.start({ path, size: { width: 1920, height: 1080 }, fps: 30 })` plus
`page.screencast.showActions()` gives a true frame rate and action highlights. Take `t0 = Date.now()` when `start()`
resolves; it lands within a frame of the video clock.

If Playwright wants a newer Chromium than is cached, `chromium.launch({ channel: 'chrome' })` uses installed Chrome.

## Convert

Browsers and GitLab play only H.264 in yuv420p reliably:

```sh
ffmpeg -i in.webm -c:v libx264 -pix_fmt yuv420p -crf 26 -preset medium -movflags +faststart out.mp4
```

## Captions and cards

Homebrew's plain `ffmpeg` has no text filters. Use `ffmpeg-full`, which has libass and drawtext. It is keg-only, so
call it by path:

```sh
brew install ffmpeg-full
FF="$(brew --prefix ffmpeg-full)/bin/ffmpeg"
"$FF" -hide_banner -filters | grep -E ' (ass|drawtext) '   # both must be listed
```

Generate one `captions.ass` from `marks.json` (a `Dialogue` line per mark, timed to the cut, not the raw take) and burn
it in as the last filter: `-vf ass=captions.ass`. Captions then live in one text file and re-render the same way on
every cut.

- Card: `-f lavfi -i color=c=black:s=1440x900:d=4` with the card text as an `ass` line or `drawtext`.
- Before concatenating, normalise every segment: `scale=1440:900,setsar=1,fps=30,format=yuv420p`.

## Speed up waits

Per mark, trim and speed it, then concat everything and burn in the captions:

```
[0:v]trim=start=A:end=B,setpts=(PTS-STARTPTS)/4,fps=30[fast];
... concat=n=N:v=1:a=0[cut]; [cut]ass=captions.ass
```

Keep `fps=30` after `setpts`, or the fast stretch carries four times the frames.

## Side by side

Record each side at 960×1080 in turn, then `[0:v][1:v]hstack=2`.

## Check the frames

```sh
ffmpeg -i v.mp4 -vf "fps=1/4,scale=400:-1,tile=6x5" -frames:v 1 sheet.png   # contact sheet
ffmpeg -ss 12 -i v.mp4 -frames:v 1 still.png                                 # one still
ffmpeg -i v.mp4 -vf freezedetect=n=0.003:d=1.5 -f null - 2>&1 | grep freeze  # dead air to trim
```

Open the sheet and stills and look at them. The stills also go in the writeup.
