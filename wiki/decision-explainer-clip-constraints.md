---
type: decision
summary: "explainer-clip: why the film is drawn the way it is, why Bloodshot is pinned and fetched, and what the number check covers."
status: active
date: 2026-12-26
---

# explainer-clip constraints

Claims are as of 2026-12-26, against Bloodshot `8613e1b` and Blood 0.0.23.

- **Everything enters and leaves on alpha.** Bloodshot's verifier rejects pops, hard cuts and blends through a colour. A
  film with hard swaps and fades from the background failed with 1140 findings.
- **The focus frame is drawn from a small accent-coloured image.** Images composite above panels, so a panel border
  would be hidden under the diagram.
- **A diagram is rasterised at three sizes.** Drawn pixels per texture pixel decides which one is sharp without aliasing
  during the push-in.
- **Text is limited to the characters the measured font tables hold.** Others are drawn at a guessed width and fail
  the verifier, so `make.ts` stops on them first.
- **Bloodshot is fetched at a pinned commit, not copied.** It is pre-1.0, breaks between versions and pins its own
  Blood, and a checkout with its toolchain is hundreds of megabytes.
- **Fonts are fetched with checksums, not committed.** The OFL allows shipping them, but the repo keeps no binaries.
- **The number check covers bar values and `sources` entries only.** Words on screen convert units (`1,403` shown as
  `1.4 GB`), so matching their digits would reject honest text.
