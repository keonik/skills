---
type: decision
summary: "explainer-clip: why each film is written from scratch with no synthetic voice, why Bloodshot is pinned and fetched, and what the checks cover."
status: active
date: 2026-12-28
---

# explainer-clip constraints

Claims are as of 2026-12-28, against Bloodshot `ff7732d` (v0.1.1) and Blood 0.0.23.

- **One film per product, no generator.** A manifest filling a fixed template of cards and bars was replaced: the films
  that worked were each designed around one object and one story.
- **No synthetic voice.** A film ships without a voice and reads with the sound off; only the person posting records one.
- **The check script wraps `bloodshot qa`.** It decodes the delivered MP4, shrinks the full-size frames and leaves
  flashes, frozen spans and loudness to Bloodshot. It adds the size, frame rate, first frame and phone copy.
- **A 9:16 film must loop.** `check.ts film` compares the last-to-first step with the ten steps either side of the
  join, counting pixels that change by more than 16 levels so encoding noise is not motion. 4:5 films are not held to it.
- **A background sound bed fails.** A film with no `--voice` must be below -50 dBFS for a quarter of its length, since
  effects leave silence and a hum, pad or music does not. Loudness is then only capped: sparse effects need not reach
  -14 LUFS. A film with no sound track only warns.
- **The looking is not scripted.** `check.ts film` writes a sheet of every tenth of a second and the first 3 seconds;
  cut-off text, wrong names and a dull opening are for eyes.
- **A nearly empty screen fails.** A frame with under 30% of the film's usual edge detail, for 0.2 s or more. It was
  calibrated on two test films, where it marked the bare moments between scenes and nothing else. A film that is bare
  throughout passes it.
- **Small-patch flashes fail.** The limit is 2 in any second, so `--max-flashes 2 --strict-small-patch`.
- **A still picture fails past 3 s.** Bloodshot records any frozen half second, which a reading hold can be.
- **The number check reads digits.** It matches each shown number to one on a committed line, allowing rounding and
  thousands. It does not read the film, so a number missing from the claims file, or spelled in words, gets past it.
- **Bloodshot is fetched at a pinned commit, not copied.** It is pre-1.0, breaks between versions and pins its own
  Blood, and a checkout with its toolchain is hundreds of megabytes.
- **Fonts are fetched, not committed.** The repo keeps no binaries.
