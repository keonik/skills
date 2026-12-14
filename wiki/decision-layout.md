---
type: decision
summary: One folder per skill under skills/, generic public wording, and a changelog line per change.
status: active
date: 2026-12-14
---

# Decision: repo layout and the public rule

As of 2026-12-14 (`keonik/skills@bc74145`):

- **One folder per skill** under `skills/<name>/`, with `name:` in `SKILL.md` matching the folder. The installer finds skills by their `SKILL.md`, so anything else at the root (`wiki/`, `README.md`, `CHANGELOG.md`) is not offered as a skill.
- **Public and generic.** `AGENTS.md` keeps personal and host-specific details out. PR #2 (2026-12-10) and PR #9 (2026-12-13) removed personal paths, internal terms and one tool's conventions, naming `gh` before `glab` and "PR" before "MR". Check new text against this before merging.
- **A changelog line per change.** Since PR #15 (2026-12-14), every PR that changes what a skill does adds a `CHANGELOG.md` line under the day's date, naming the skill and the PR. Lead with **Action needed:** when users must run something.
- **Few, broad skills.** PR #11 merged seven `deps-*` skills into one that detects which ecosystems a repo has and reads only those references. Prefer one skill with progressive disclosure over several narrow ones.
- **Frontmatter must parse strictly.** PR #1 quoted a `description` so the `skills` CLI's YAML parser accepted it. Quote any description that contains `: `.

Related: [install and update gaps](problem-install-update.md), [knowledge map](knowledge-map.md).
