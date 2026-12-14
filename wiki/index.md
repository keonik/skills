# Wiki index

Agent memory for this repo: short, interlinked pages that future sessions read before working here. Seeded 2026-12-14 at `keonik/skills@bc74145`. This folder has no `SKILL.md`, so `npx skills add` does not offer it as a skill.

## Start here

- [Where knowledge lives](knowledge-map.md): which file answers which question.

## Decisions

- [Repo layout and the public rule](decision-layout.md): one folder per skill under `skills/`, generic wording, a changelog line per change.

## Recurring problems

- [Install and update gaps](problem-install-update.md): what `npx skills update` misses, and how renames reach users.
- [Doc drift](problem-doc-drift.md): where the docs disagree with each other or the history, found 2026-12-14.

## Conventions

- One page per thing: a decision, a recurring problem or a skill. Link related pages.
- Cite sources (PRs, `CHANGELOG.md`, a skill's files); don't copy them.
- Date every claim and cite `keonik/skills@<sha>` for claims about files. Never write a bare "currently".
- When something changes, add a new dated claim and mark the old one _superseded_. Leave the old text as written.
- Public repo: nothing personal or host-specific (`AGENTS.md`).
- Never put a `SKILL.md` under `wiki/`: the installer would offer the folder as a skill.
