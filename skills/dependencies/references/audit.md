# Dependency audit

Survey everything, change nothing, and hand back a report someone can act on. policy.md supplies the rules
(tiers, effort, buckets, fix paths); each ecosystem reference's **Survey** section supplies the commands. This
file decides what to survey and what the report says.

The audit is **read-only**. Its only writes are a scratch worktree and a frozen install inside it.

## 1. Pin what you audit

Audit what ships: `git fetch origin <base>`, then a fresh worktree at `origin/<base>`, where `<base>` is the
branch PRs target (SKILL.md step 4). Run every later step inside that worktree, on
the runtime the project pins (each ecosystem reference says how). Install frozen (`bun install --frozen-lockfile`,
`uv sync --frozen`) so the survey tools see the real tree. You may try a fix there (`bun update <pkg>`) to
confirm its fix path; reset it afterwards. Done when the report header can name the base branch and commit.

## 2. List the units

A **unit** is one lockfile or image set, owned by one ecosystem reference. Find them with SKILL.md step 1.
Drop what the units file's exceptions skip, with its reason; an exception naming a path
that no longer exists is a finding (the units file is stale). Done when every tracked lockfile and Dockerfile is in a unit or listed as out
of scope with the reason (fixtures, examples, a vendored tool).

## 3. Survey each unit

Run the owning reference's Survey section in full: outdated, advisories at every severity, drift (bun), and the
image tags and scans (images). Done when every unit has all of them recorded, including an explicit "none".

## 4. Classify every finding

- **Advisory** → its **fix path**, the cheapest that works: direct bump in range · in-range transitive
  re-lock · parent bump · override across the parent's range · major · no fixed release. Mark a path you
  inferred but didn't try as *(expected)*. Reach: shipped code, dev or build only, or tests only, from the
  dependency path (`bun why`); for no fixed release, also grep whether the project calls the vulnerable API.
- **Outdated package** → tier (a transitive takes the tier of what consumes it), effort and bucket. Read the changelog for every major and every tier 2–3
  minor; rate the rest from the version span and mark them *unread*. Buckets: the PR,
  a planning issue (a major needing code changes, or a check only a human can run), or deferred (held by a
  release-age gate). Name the files a major's breaking changes hit.
- **Drift** → the version to converge on, and whether it belongs in the catalog.

Done when every row has a fix path or a tier, effort and bucket. A row with a blank is unfinished legwork.

## 5. Check the ground the fixes stand on

- Lockfile hygiene: `bun dedupe --check` (or the ecosystem's equivalent) on the base branch itself.
- Runtime pin: is the package manager or toolchain version pinned, and where.
- Images: floating tags, bases past end of life.
- Validation per unit: what would prove each fix, from the units file's validation (a step it names
  that the run doc lacks is a finding). For bun, `validate.sh --dry-run <every workspace>` lists
  the checks the repo really has. Flag units with no tests, a suite that hangs or needs a live service, or no lint or
  typecheck, since there a passing gate proves little.

## 6. Check the holds

For each Open row of `wiki/problem-dependency-holds.md` (run.md **Holds**), run its Check. Done when each hold
reads *cleared* (what to remove) or *still waiting*.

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
### PR batch (minors and patches, plus majors needing no code)
| Package (one row per family) | Unit | Current → target | Tier | Effort | Changelog or *unread* |
### Planning issues
- <pkg> <current> → <target>: <breaking changes and the files they hit>, effort, validation needed, blocks/blocked by
### Deferred
- <pkg>: <why: release-age gate until <date>, pinned on purpose>

## Drift
<dep: ranges seen per workspace → converge on>

## Holds
| Hold | Since | Check passes? | When it clears |

## Hygiene and validation
<dedupe state, runtime pin, floating or EOL images, the checks each unit has, coverage gaps>

## Order of operations
<security PR → upgrade PR → each planning issue, with what each waits on>
```
