---
name: setup
description: Record the choices keonik skills would otherwise ask each run (diagram checker, recorder, ffmpeg, dependency mode, wiki, comment ratchet, Bun) as small docs/agents files. Use once per repo or machine, or when a skill suggests running setup.
disable-model-invocation: true
---

# Setup

Each skill reads its answers from `docs/agents/<topic>.md` instead of asking. This skill asks once and writes them. It follows
[setup-matt-pocock-skills](https://github.com/mattpocock/skills) (MIT), and shares its `docs/agents/` folder, so issue tracker,
triage labels and domain docs are written by that skill, not this one. See [CREDITS.md](CREDITS.md).

Lookup order for every topic: the repo's `docs/agents/<topic>.md`, then `~/.claude/docs/agents/<topic>.md`, then the skill's
default. A repo file overrides the global one.

## Process

1. **Explore.** Run the probes in [references/topics.md](references/topics.md) and read which `docs/agents/*.md` already
   exist, in the repo and globally. Done when each topic is `recorded`, `settled by what's installed`, or `open`.
   A skill with no entry in `references/topics.md` has no choices to ask.
2. **Present** one table: topic, what you found, the answer you'd record. Skip topics already recorded unless the user wants
   to change them, and topics whose skill is irrelevant (no `wiki/`, no Dockerfile, no comments to ratchet).
3. **Ask one topic at a time**, recommended answer first, one line of explainer only where the choice branches. Questions are in
   `references/topics.md`.
4. **Scope.** Personal tool choices (`pr`, `prove-it`, `product-demo`) default to `~/.claude/docs/agents/`, so every repo
   inherits them. Facts about the repo (`dependencies`, `wiki`, `delete-comment`, `adr-governs`) default to the repo's
   `docs/agents/`. Offer the other scope only when the user asks.
5. **Show the drafts, then write.** Each file is a few lines: `Key: value`, no prose. Public repo: no hostnames, usernames or
   absolute paths in a repo file; those go in the global one. Don't create or edit AGENTS.md or CLAUDE.md, and add no
   `## Agent skills` entries beyond what the Matt Pocock skill writes.
6. Tell the user which skills now read what, and that they can edit the files directly.

## Rules

- Never ask in a skill what a file here already answers.
- A missing file is not an error: the skill uses its default and says once that `setup` exists.
- Re-running updates files in place and leaves keys it doesn't own.
