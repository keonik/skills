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
- **Small-patch flashes fail.** The limit is 2 in any second, so `--max-flashes 2 --strict-small-patch`.
- **A still picture fails past 3 s.** Bloodshot records any frozen half second, which a reading hold can be.
- **The number check reads digits.** It matches each shown number to one on a committed line, allowing rounding and
  thousands. It does not read the film, so a number missing from the claims file, or spelled in words, gets past it.
- **Bloodshot is fetched at a pinned commit, not copied.** It is pre-1.0, breaks between versions and pins its own
  Blood, and a checkout with its toolchain is hundreds of megabytes.
- **Fonts are fetched, not committed.** The repo keeps no binaries.
