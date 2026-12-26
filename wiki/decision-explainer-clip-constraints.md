---
type: decision
summary: "explainer-clip: why the film is timed to narration and drawn this way, why Bloodshot is pinned and fetched, and what the number check covers."
status: active
date: 2026-12-26
---

# explainer-clip constraints

Claims are as of 2026-12-26, against Bloodshot `8613e1b` and Blood 0.0.23.

- **Narration sets the clock.** A beat lasts as long as its sentence, or as long as its words take to read plus a beat.
  The first silent version put a full page on screen for a fixed time and was too dense to read on a phone.
- **45 s is the default target, and a long film is cut, not sped up.** Shorts, X and LinkedIn want 30 to 60 s. Faster
  speech or shorter beats would bring back the unreadable clip, so `make.ts` warns and lists the longest beats.
- **Scenes are layers that push, not fades.** Fading out then in left nearly empty frames. A push keeps both scenes on
  screen; the bleed exemption from the verifier's frame-edge rules is declared only while a scene is moving.
- **Scene boundaries are declared cuts.** Without them the verifier reads an arriving scene as a pop-in.
- **One shutter sample.** The 3D scene is traced once per sample: 16 samples rendered at 0.3 fps, one at 6.5 fps. With
  one sample the verifier allows 48 px of travel a frame, which sets the push at 1.1 s.
- **Only dark themes get 3D.** The verifier does not see the 3D pass and judges contrast against black, and the tone
  mapper turns a light backdrop grey. A dark backdrop is lifted slightly so it matches the flat background.
- **The voice is made in a child process.** Under Bun 1.5.0, `process.exit` with the ONNX runtime loaded crashes.
- **Kokoro, not the system voice.** Apple's licence limits system voices to personal, non-commercial use.
- **Text is limited to the characters the measured font tables hold.** Others are drawn at a guessed width and fail
  the verifier, so `make.ts` stops on them first.
- **Bloodshot is fetched at a pinned commit, not copied.** It is pre-1.0, breaks between versions and pins its own
  Blood, and a checkout with its toolchain is hundreds of megabytes.
- **Fonts and the voice model are fetched, not committed.** The repo keeps no binaries.
- **The number check reads digits.** It matches them to the scene's source values, allowing rounding and thousands, so
  `1,403` may read `1.4`. Numbers spelled out in words get past it.
