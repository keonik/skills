---
name: product-demo
description: Build or revise a customer-facing demo video or live walkthrough that follows one user through a complete journey. Use for a product demo, a customer or stakeholder walkthrough, or a revision of one. For evidence that a PR works, use prove-it; for a motion-graphics clip of numbers, diagrams or screenshots, explainer-clip.
---

# Product demo

`prove-it` shows a reviewer that a change works. A product demo shows a customer why they would want the product. Its
unit is one person's journey, from their first action to an outcome they care about. It reuses `prove-it`'s real stack,
recorder and frame checks, and replaces its story, its captions and its PR writeup.

Read `docs/agents/product-demo.md` (repo, then `~/.claude/docs/agents/`) for the brand font, colors, product name and `Demo dir:`; with none, take them from the product and suggest `setup-project` once.

## Steps

1. **Find what exists.** Look for the current demo script, scenario, recordings and end-to-end tests before writing a
   new story. When revising, keep the agreed opening, prompts and ending unless the user changes them. Done when you can
   list every beat of the last version, including the ones done live and never written down. Ask if you can't.

2. **Write the shot list.** Name the audience, the question they have, and the payoff they should see. For each beat,
   write what the user does or types, what visibly changes, and what the viewer must understand before the next one.
   - If the repo has `wiki/features.md`, choose beats from it and put each feature's ID in the list. Prefer Shown or
     above with no known problem, and start from the page's demo ranking if it has one. Tell the user about any beat
     that has never been recorded.
   - Give each beat context before its payoff. If two features look alike, say how they differ before showing either.
   - Show the list to the user before recording a new story. Done when each beat earns its place and the last one is
     the payoff.

3. **Dry-run the whole journey** in one session, on the real stack (`prove-it` step 2, when installed). Warm the model up
   first, so its first load isn't in the take. Run each prompt several times: a prompt that works most of the time will
   fail on camera. When one fails, find out why and fix the product or the tool definition. Don't coach the prompt until
   it passes. Done when the run reaches the payoff with no retries or follow-up prompts.

4. **Record one continuous take** at the highest quality the recorder allows (`prove-it` step 3). When a layer, a setting
   or a prompt changes, record again from the beginning: a patched-in scene leaves the state before and after it
   inconsistent. Done when the raw take runs from the first beat to the last.

5. **Watch it as the customer would**, start to finish at viewing size, then check frames around every alert, reply and
   choice. Hold it to the [standards](#standards). A product bug goes through `prove-it` step 5. Pacing and captions are
   a re-cut. A missing or wrong action is a new take.

6. **Deliver** the video, or the script for a live run with its reset point and the dependencies that could derail it.
   - Put the final cut somewhere that lasts, with the shot list, raw take and edit settings. A temp folder gets cleared.
   - Say which planned beats it doesn't show, and what was seeded, scripted or replayed.
   - If the repo has `wiki/features.md`, update each feature used: **Shown** with the link, or `known problem` with the
     issue.

## Standards

Most of these came from a person sending a demo back.

**The story**

- **Prompts sound like the customer.** "Show me Denver", not the name of a tool or the steps to take. A prompt that
  guides the model hides whether the product works.
- **The product does the work.** If the story is that chat can do it, ask chat to do it. Don't click the setting by
  hand, and don't script the result on the model's behalf.
- **One prompt, one result.** Combine requests a person would naturally combine, and cut the follow-ups.
- **Every action visibly changes something.** Filtering to large items proves nothing if only large items were showing.
  Set up the before so the after is obvious.
- **A decision shows its reason.** When an alert asks for a choice, frame the cause, the options and the result: pan to
  them, hover each option, choose, and hold while the choice takes effect.
- **Causes are visible when they happen.** If an event triggers an alert, the viewer sees the event arrive.

**The frame**

- **Nothing covers the action.** Captions stay clear of alerts, controls and replies. Check every edge for cropping and
  black borders.
- **The product gets the room.** Close sidebars and panels the story doesn't use, before recording. Cropping them out
  afterwards costs quality. Leave tool-call details collapsed.
- **The user looks human.** A solid, visible cursor that moves smoothly, typing at a readable speed, and a pause to read
  before acting.
- **Background layers stay in the background.** Tone down anything that competes with what the viewer should follow.

**Words on screen**

- **A caption adds something.** Drop any that repeat what the frame already shows.
- **Titles name the feature**, not the scenario or the test data.
- **Use the product's or company's own font and colors** for titles and transitions.
- **End on the product.** Hold the outcome on screen. Don't summarize it on a black card.
- **Waits are cut or sped up,** and a jump in time is labelled.
- **Be honest about what's staged.** Label seeded data, scripted events and replayed replies where a viewer would take
  them for live.
