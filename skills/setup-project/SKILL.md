---
name: setup-project
description: Set up a project end to end. Create or check its remote, record the choices keonik skills would otherwise ask each run as small docs/agents files, install local git guards, then hand off to the owner's own registry skill. Use for a new project, once per existing repo or machine, a rename or a retirement, or when a skill suggests running setup-project.
disable-model-invocation: true
---

# Setup project

One pass puts a project where every other skill expects it. Each skill reads its answers from `docs/agents/<topic>.md` instead of
asking; this one asks once and writes them. The choices phase follows
[setup-matt-pocock-skills](https://github.com/mattpocock/skills) (MIT) and shares its `docs/agents/` folder, so issue tracker,
triage labels and domain docs are written by that skill, not this one. See [CREDITS.md](CREDITS.md).

Lookup order for every topic: the repo's `docs/agents/<topic>.md`, then `~/.claude/docs/agents/<topic>.md`, then the skill's
default. A repo file overrides the global one.

[`defaults/`](defaults/) holds the global file for `delete-comment`, `adr-governs` and `wiki`, and `domain.md`: ADRs in
`docs/adr/`, superseded ones in `docs/adr/superseded/`, a flat `wiki/`, the bash comment ratchet. Run
`scripts/install-defaults` once per machine to copy the ones `~/.claude/docs/agents/` lacks. It never overwrites a file
unless given `--force`. Run it before the first `Choices` phase, and after updating the skills.

## Process

1. **Mode.** One of `new` (no repo yet), `existing`, `rename` (name, owner or path changed) or `retire` (archived or deleted).
   Read the README, AGENTS.md and recent commits so every description matches what the project is. Done when the mode and a
   one-line description are settled.
2. **Explore.** Mark each row below `done`, `missing` or `open`. Probes for the choices are in
   [references/topics.md](references/topics.md); read which `docs/agents/*.md` exist, in the repo and globally.

   | Phase | Row |
   |---|---|
   | Remote | git remote, owner, visibility, default branch |
   | Choices | one per topic in `references/topics.md` that applies |
   | Guards | each guard in [references/guards.md](references/guards.md) |
   | Registry | the skill named by `Registry:` in `docs/agents/setup-project.md`, if any |

3. **Present** one table: row, what you found, the change you propose. Skip rows already `done` unless the user wants to change
   them, and topics whose skill is irrelevant (no `wiki/`, no Dockerfile, no comments to ratchet). Done when the user approves
   the table once.
4. **Apply**, phase by phase:
   - **Remote.** Create or fix it under the owner the user names; ask visibility, recommend private.
   - **Choices.** Ask one topic at a time, recommended answer first, one line of explainer only where the choice branches.
     Personal tool choices (`pr`, `prove-it`, `product-demo`) go to `~/.claude/docs/agents/`; facts about the repo
     (`dependencies`, `wiki`, `delete-comment`, `adr-governs`) go to the repo's `docs/agents/`. Show the drafts, then write:
     each file is a few lines of `Key: value`, no prose. Public repo: no hostnames, usernames or absolute paths in a repo file.
     Don't create or edit AGENTS.md or CLAUDE.md.
   - **Guards.** Follow `references/guards.md`. Guards live in `.git/hooks`, which git never tracks.
   - **Registry.** Invoke the named skill with the mode, the repo path and the one-line description. With no `Registry:` line,
     skip the phase.
5. **Verify.** Re-run step 2. Done when every row reads `done`; list every PR opened with its full URL, and tell the user which
   skills now read what.

## Rename and retire

On `rename`, search every file the phases touched, and the registry skill's lists, for the old name, path and URL: one left
behind is a stale row. On `retire`, archive the remote, run `scripts/install-guard --remove <repo>`, and pass the mode to the
registry skill.

## Rules

- Never ask in a skill what a file here already answers.
- A missing file is not an error: the skill uses its default and says once that `setup-project` exists.
- Re-running updates files in place and leaves keys it doesn't own.
