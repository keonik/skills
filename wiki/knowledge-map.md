# Where knowledge lives

Checked 2026-12-14 at `keonik/skills@bc74145`.

| Question | Read |
| --- | --- |
| Rules for changing this repo | `AGENTS.md` (changelog line per change, public rule) |
| What each skill does | `README.md` table; the skill's `SKILL.md` frontmatter `description` |
| What changed, and what users must run after updating | `CHANGELOG.md` (**Action needed** entries) |
| Who a forked skill credits | the skill's `CREDITS.md` (`pr`, `delete-comment`) |
| Why a skill reads the way it does | its PR body; most PRs since #8 fold in lessons from real runs or audits |

## Skills

As of `keonik/skills@bc74145` there are seven skills, each a folder under `skills/` with a `SKILL.md` and, where needed, `references/` (loaded on demand) and `scripts/`.

| Skill | Added | Notes |
| --- | --- | --- |
| `pr` | #1 (2026-12-10) | forked from mattpocock/skills with a Why section; summary examples in `references/summary-views.md` |
| `delete-comment` | #1 | sets up its own comment ratchet since #13 |
| `dependencies` | #1 as seven `deps-*` skills | merged into one `deps` skill in #11, renamed `dependencies` in #17 (2026-12-14); per-ecosystem files in `references/`; a repo's units file defaults to `.workflow/automations/deps/units.md` |
| `prove-it` | #6 (2026-12-11) | records a video of a change and fixes what it exposes |
| `pr-queue` | #7 (2026-12-13) | |
| `prune-branches` | #7 | |
| `adr-governs` | #13 (2026-12-14) | ships the `adrs` script |

Related: [layout](decision-layout.md).
