---
type: problem
summary: What npx skills update misses, and how renames and removals reach users.
status: active
date: 2026-12-14
---

# Recurring problem: install and update gaps

What users have of these skills depends on how they installed them, and `npx skills update` doesn't converge on what the repo holds.

| Date | What happened | Where |
| --- | --- | --- |
| 2026-12-10 | an unquoted `description` failed the CLI's strict YAML parse, so the skill didn't install | PR #1 |
| 2026-12-14 | `update -g` doesn't install skills added since the first install, and keeps skills deleted here | `CHANGELOG.md` header, PR #15 |
| 2026-12-14 | the advice to run `update -g --discover` was wrong: on a global install it reported "up to date" and added nothing. Re-running `npx skills add keonik/skills -g` works | PR #18, superseding the advice in #15 |
| 2026-12-14 | two renames in one day (`deps-*` → `deps` in #11, `deps` → `dependencies` in #17) each needed users to remove the old skill and add the new one | `CHANGELOG.md`, **Action needed** entries |

Lessons as of 2026-12-14:

- Treat a rename or removal as a breaking change: write the exact `npx skills remove` and `npx skills add --skill` commands under **Action needed**.
- Test install advice on a real global install before publishing it, as #18 did.
- Avoid renaming a skill twice in a row; pick the final name the first time.

Related: [layout](decision-layout.md), [doc drift](problem-doc-drift.md).
