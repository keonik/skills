---
name: deps-audit
description: Read-only dependency audit of a whole repo across every ecosystem (bun, Go, uv, container images) — advisories with their fix path, outdated packages sorted into deps-policy's MR / planning-issue / deferred buckets, drift and lockfile hygiene, and the validation each fix would need — written up as one report. Use when asked to audit dependencies, check dependency health or security posture, do a dry run of a deps run, or plan an upgrade sweep before changing anything.
---

# Dependency audit

The report side of the deps skills: survey everything, change nothing, and hand back a report someone can act
on. **deps-policy** supplies the rules (tiers, effort, buckets, fix paths); each ecosystem skill's **Survey**
section supplies the commands. This skill decides what to survey and what the report says.

The audit is **read-only**. Its only writes are a scratch worktree and a frozen install inside it.

## 1. Pin what you audit

Audit what ships: `git fetch origin <base>`, then a fresh worktree at `origin/<base>`, where `<base>` is the
branch MRs target (the units file names it; else `main`). Run every later step inside that worktree, on
the runtime the project pins (each ecosystem skill says how). Install frozen (`bun install --frozen-lockfile`,
`uv sync --frozen`) so the survey tools see the real tree. You may try a fix there (`bun update <pkg>`) to
confirm its fix path; reset it afterwards. Done when the report header can name the base branch and commit.

## 2. List the units

A **unit** is one lockfile or image set, owned by one ecosystem skill. Take them from the project's units file
when it has one (deps-policy); an ecosystem it doesn't list is absent, and a tracked lockfile no unit covers
is a finding (the units file is stale). Otherwise find them: `git ls-files` for `bun.lock`, `go.mod`, `uv.lock`,
`Dockerfile*`, compose files and CI `image:` lines. Done when every tracked lockfile and Dockerfile is in a unit or listed as out
of scope with the reason (fixtures, examples, a vendored tool).

## 3. Survey each unit

Run the owning skill's Survey section in full: outdated, advisories at every severity, drift (bun), and the
image tags and scans (images). Done when every unit has all of them recorded, including an explicit "none".

## 4. Classify every finding

- **Advisory** → its **fix path**, the cheapest that works: direct bump in range · in-range transitive
  re-lock · parent bump · override across the parent's range · major · no fixed release. Mark a path you
  inferred but didn't try as *(expected)*. Reach: shipped code, dev or build only, or tests only, from the
  dependency path (`bun why`); for no fixed release, also grep whether the project calls the vulnerable API.
- **Outdated package** → tier (a transitive takes the tier of what consumes it), effort and bucket. Read the changelog for every major and every tier 2–3
  minor; rate the rest from the version span and mark them *unread*. Buckets: the MR,
  a planning issue (a major needing code changes, or a check only a human can run), or deferred (held by a
  release-age gate). Name the files a major's breaking changes hit.
- **Drift** → the version to converge on, and whether it belongs in the catalog.

Done when every row has a fix path or a tier, effort and bucket. A row with a blank is unfinished legwork.

## 5. Check the ground the fixes stand on

- Lockfile hygiene: `bun dedupe --check` (or the ecosystem's equivalent) on the base branch itself.
- Runtime pin: is the package manager or toolchain version pinned, and where.
- Images: floating tags, bases past end of life.
- Validation per unit: what would prove each fix, from the unit's steps in AGENTS.md's Run and validate
  (a unit naming a step that section lacks is a finding). For bun, `validate.sh --dry-run <every workspace>` lists
  the checks the repo really has. Flag units with no tests, a suite that hangs or needs a live service, or no lint or
  typecheck, since there a passing gate proves little.

## The report

Return it in the conversation; save it to a file or an issue only when asked.

```markdown
# Dependency audit: <repo> @ <base> <short sha>, <date>
<units audited, one line each: path · ecosystem>. Out of scope: <paths and why>.

## Summary
<advisories by severity · outdated count by bucket · the one thing to do first>

## Security
| Package | Unit | Severity | Installed → fixed | Fix path | Reach | Tier |

## Upgrades
### MR batch (minors and patches, plus majors needing no code)
| Package (one row per family) | Unit | Current → target | Tier | Effort | Changelog or *unread* |
### Planning issues
- <pkg> <current> → <target>: <breaking changes and the files they hit>, effort, validation needed, blocks/blocked by
### Deferred
- <pkg>: <why: release-age gate until <date>, pinned on purpose>

## Drift
<dep: ranges seen per workspace → converge on>

## Hygiene and validation
<dedupe state, runtime pin, floating or EOL images, the checks each unit has, coverage gaps>

## Order of operations
<security MR → upgrade MR → each planning issue, with what each waits on>
```
