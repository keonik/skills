---
name: prove-it
description: Record a video proving a change works, driven the way a user would drive it, fixing the bugs the recording exposes, then attach it as evidence. Use when asked for a video, a demo, a screen recording, proof for a PR/MR, or to "prove it works"; and after a large spec is built.
---

# Prove it

The video is the last verification step, not decoration. Recording a change end to end, on the real stack, finds bugs that
tests missed; finding and fixing them is half the point. A video that still shows a bug is a failed take.

## Steps

1. **Script the story.** Write the shot list from the spec, issue or MR: each acceptance criterion becomes a scene a
   viewer can see happen. Name the audience. Approvers need to see the outcome and its guardrails; developers need to
   see how to use it. When both matter, plan two cuts. Done when every criterion maps to a scene, and anything the
   video cannot prove is listed as a gap.

2. **Stand up the real stack.** Real services, real models, real data paths. Mock nothing the viewer will assume is
   real. Use throwaway databases and ports away from the developer's own; stop only processes you started. Check that
   every dependency answers (VPN, model gateway, auth) before the first take, and treat a timeout as reachability
   first, not a revoked key. Wrap long runs in `caffeinate` on macOS. Done when one dry run reaches the last scene.

3. **Record.** Pick the branch:
   - Browser app: read [references/browser.md](references/browser.md).
   - Terminal tool: read [references/terminal.md](references/terminal.md).

   Record each take from a clean state: reset the repo, wipe the app's sessions, undo side effects of the failed
   take. Record one at a time; concurrent recordings drop frames.

4. **Watch the take.** Look at frames, never just the test log: build a contact sheet and pull stills at each scene
   (commands in [references/browser.md](references/browser.md#check-the-frames)). Hold the take to the
   [standards](#standards). Done when every scene shows its criterion and nothing in the frame is broken.

5. **Fix what it found.** Triage every critique as **product bug** or **video-only** (pacing, captions, cards,
   trims).
   - Product bug: a failing regression test, then the fix, then re-record. Report each as symptom, root cause
     (`file:line`), fix, test.
   - Video-only: re-cut, don't re-record. Keep every raw take and its `marks.json`; the cut is rebuilt from them in
     seconds, while a re-record re-runs the real stack and gets a different take. Video-only work never blocks the
     merge; it goes in a follow-up branch.
   - Re-record only when the product changed, a frame shows a bug, or main moved under the take. If a re-record
     replays recorded responses (`page.routeFromHAR`) instead of calling the real model, the end card says so.

   Keep demo-only files out of product commits.

6. **Cut.** Trim dead air, speed up waits with a caption saying so, add a start card saying what is shown and what
   stands in for what, and an end card saying what was real ("Recorded on <model>. Waits sped up 4×."). Proof cuts
   stay under about a minute; a reel under three.

7. **Deliver.** Read [references/delivery.md](references/delivery.md). The writeup goes in the PR/MR body through
   the `pr` skill's **Evidence** section: the video, a pass/fail table of scenes against criteria, the bugs found and
   fixed, and the gaps the video does not prove (synthetic data, skipped paths).

## Standards

Each came from a reviewer rejecting a take.

- **Driven like a user.** Through the real UI or the real chat, not a script poking APIs. For an API-only feature,
  build a small narrated console page and drive that.
- **The story starts at frame one.** Do setup (login, seeding, navigation) before recording or cut it. Seek scenario
  playback to where the action is.
- **The subject fills the frame.** Collapse sidebars and panels that are not part of the story. Nothing overlaps the
  controls being used; a clipped control is a product bug.
- **Followable pace.** A visible cursor, typed text at human speed, a beat (~1.2 s) after each action.
- **No unexplained waits.** Speed up model thinking and loading, captioned ("Fast-forwarding while the model
  thinks"). Remove freezes.
- **Show the right product.** When one app drives another, cut between them so the viewer never mistakes which is
  under test.
- **Honest captions.** Only quote times, numbers and states the viewer can see in the frame.
- **Neutral identity.** A demo user, a demo path, no real names, tokens or internal hostnames on screen.
