# Browser recordings

## Record

Write the demo as a throwaway copy of the feature's real spec (e.g. `zz-demo-<name>.spec.ts`), run it through the
repo's own Playwright config, and delete it after; the committed spec stays clean. Running through the config keeps the
repo's `webServer`, `baseURL`, port and model env vars, so the take hits the same app the tests do. Open the config
first and pass whatever env it reads (port, base URL, model id). If it sets `channel` to `chrome` or `chromium`, run with
`--headed`: headless, those can record a grey strip along the bottom of the page.

The demo copy adds:

- the recorder, started from the test's `page`. Prefer `page.screencast` (Playwright 1.64+): `recordVideo` delivers
  about 27 real fps whatever is asked.
  ```ts
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.screencast.start({ path: 'raw/take.webm', size: { width: 1440, height: 900 }, fps: 30 });
  await page.screencast.showActions({ style: { title: 'display: none' } }); // cursor only: titles print locators and typed values
  const t0 = Date.now(); // lands within a frame of the video clock
  ```
  On older versions use a context with `recordVideo: { dir, size: { width: 1440, height: 900 } }`, always with `size`:
  without it the output is 800×450. `recordVideo` draws no cursor, so add one with `page.addInitScript` (a dot that
  follows `mousemove`).
- human typing: `locator.pressSequentially(text, { delay: 35 })`;
- a `page.waitForTimeout(1200)` beat after each click;
- the times the cut needs, as `Date.now() - t0`: the start of each step and each slow wait's start and end. Write them
  into `raw/cut.json` (shape in SKILL.md step 6) at the end of the test.

If Playwright wants a newer Chromium than is cached, run `npx playwright install chromium`, or use installed Chrome with
`launchOptions: { channel: 'chrome' }` and `--headed`.

## Side by side

Record each side at 960×1080 in turn, then `[0:v][1:v]hstack=2` before cutting.

## Check the frames

```sh
FF=${FFMPEG:-ffmpeg}   # macOS: $(brew --prefix ffmpeg-full)/bin/ffmpeg
"$FF" -i v.mp4 -vf "fps=1/4,scale=400:-1,tile=6x5" -frames:v 1 sheet.png   # contact sheet
"$FF" -ss 12 -i v.mp4 -frames:v 1 still.png                                 # one still
"$FF" -i v.mp4 -vf freezedetect=n=0.003:d=1.5 -f null - 2>&1 | grep freeze  # dead air to trim
```

Open the sheet and stills and look at them. The stills also go in the writeup.
