---
type: problem
summary: Where AGENTS.md, CHANGELOG.md and PR titles disagreed with the history on 2026-12-14.
status: active
date: 2026-12-14
---

# Recurring problem: doc drift

Found 2026-12-14 at `keonik/skills@bc74145`. Fix one when you touch it, then strike it here with a dated note.

| Doc | Says | The history says |
| --- | --- | --- |
| `AGENTS.md` | every changelog line names the PR number | five 2026-12-14 lines from PR #16, and the line from PR #18, have no PR number |
| `CHANGELOG.md`, 2026-12-14, #11 entry | install the merged skill with `--skill deps` | `deps` was renamed `dependencies` in #17 the same day; that command no longer finds a skill. Use the #17 entry above it |
| PR #11's title | "Collapse the deps-* skills into one dependencies skill, with GitHub Actions" | its commit (`keonik/skills@933e66d`) is "Collapse the seven deps-* skills into one deps skill"; the rename and GitHub Actions came in #17. Trust `git log`, not the edited title |

Related: [install and update gaps](problem-install-update.md).
