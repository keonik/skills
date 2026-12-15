# Dependency run

One job on one repo, start to finish: the security or upgrade job from policy.md's **Two jobs**. policy.md holds
the rules; the ecosystem reference for each detected component holds the commands. In a run, a major goes to the
escalation list as a planning issue.

## Modes

The units file names the mode; a person's request can override it.

- **safe-path**: make only changes that pass a mechanical test, and escalate everything else. Built for
  unattended runs and smaller models. A change is **safe** when it is one of:
  1. a direct dependency raised to the fixed or newer version **in the same major**: raise the range floor
     (`^4.6.2` → `^4.6.7`) or, for an exact pin, the exact version;
  2. a transitive dependency whose fixed version already satisfies its parents' declared ranges, re-locked
     with the owning ecosystem's command (bun: `bun update <pkg>`), lockfile only, no manifest change;
  3. an image tag on the same line (`oven/bun:1.4.4` → `1.4.5`), with every other pin site of that runtime
     (the ecosystem reference lists them) in the same commit.
  4. a GitHub Action moved to a newer tag in the same major, or pinned from its tag to that tag's commit SHA,
     with the tag as a trailing comment and every use of it in the same commit.

  Everything else **escalates**: a major, an override, a parent bump, any code change, a tier 3 package, a
  safe change that fails validation, and anything you are unsure of. Escalating is the correct outcome for
  these, not a failure: a person or a larger model picks them up from the list.
- **full**: policy.md as written, including security majors, overrides and code fixes.

## Steps

Each step ends on its check. Work only inside the run's worktree; leave `git stash` and the main checkout alone.

1. **Read the units file and the run doc it points to.** Check: you can state the base
   branch, mode, job, each unit's ecosystem and the exact commands of its validation.
2. **Make the worktree.** `git fetch origin <base>`, then
   `git worktree add -b chore/deps-<job>-<YYYY-MM-DD> <scratch>/<repo>-<job> origin/<base>`, and install frozen
   on the runtime the project pins, both as the ecosystem reference says (bun: `bun install --frozen-lockfile`). Check: `git status` in the worktree
   is clean and on the new branch.
3. **Survey.** Security job: first run each Open hold's Check (**Holds** below). A hold that cleared becomes a
   row of this run: remove the workaround its "When it clears" names, and move the row to Cleared in the same
   commit. Then run audit.md steps 2 to 4 for every unit. Drop rows that an open PR already moves
   (`gh pr list --search deps` / `glab mr list --search deps`, then read its diff). Check: a list where every row has package, unit,
   installed → target, advisory id (security job), and a class: *safe 1/2/3* or *escalate* with the reason.
4. **Apply the safe rows**, one package family per commit, then re-lock with the ecosystem's commands
   (bun: `bun install && bun dedupe`). Commit message:
   `<type>(deps): <package> <old> → <new> (<advisory ids, or "patch"/"minor">)`, with `<type>` chosen per
   policy.md's **Commit and PR type** (`fix` when runtime dependencies or shipped images change, `chore` for dev-only tooling).
5. **Validate** each touched unit with its validation. If one fails, revert the newest
   commit, move that row (or cleared hold) to escalate with the failing output's first error, and validate again. Check: every
   step exits 0 on the branch (or the branch has no commits left).
6. **Re-survey on the branch.** Check: no safe row is still listed; every row still listed is on the
   escalation list.
7. **Self-review.** Walk each risky change: an override across a major, a global override, a removal, a
   Dockerfile change. Prove overrides by policy.md's **Overrides** rule and its override block diff (**PR
   hygiene**), a removal by **What goes where**, a Dockerfile change by images.md. Check: each
   change has a one-line "how this was proven", each unproven change is on the escalation list, and every
   override, `--replace`, distro-upgrade step or pin the branch adds, and every known unfixed finding it accepts,
   has an Open row in the holds page on the branch.
8. **Hand off.**
   - No commits: no PR. Report the escalation list only.
   - `local-only` (the request says so): write the PR description to `<scratch>/<repo>-<job>.md`, keep the
     branch, and stop there.
   - Otherwise: `git push -u origin <branch>` and
     open the PR with the repo's forge CLI (`gh pr create --base <base>`, `glab mr create --target-branch
     <base> --remove-source-branch`), with the title (its type per policy.md's **Commit and PR type**) and the `Refs` line the repo's conventions give. Stage explicit
     paths only.

   The PR description has four parts: **Changes** (package, unit, old → new, advisory, safe kind),
   **Escalated** (package, unit, why, suggested fix path), **Validation** (the command and its result), and
   **Proof** (step 7's lines).
9. **Report**: the PR link or description file, counts fixed and escalated, the escalation list, and one line per
   hold still open: `<hold>: still waiting`.

## Holds

`wiki/problem-dependency-holds.md` tracks fixes waiting on upstream. A repo with no `wiki/` gets one the first time
a run needs a row: `wiki/index.md` and this page, as the `wiki` skill says; an existing `index.md` gets a link to
the page in the same commit. The page:

```markdown
---
type: problem
summary: "Dependency fixes waiting on upstream, and the workarounds to remove when they land."
status: active
date: <YYYY-MM-DD>
---
# Recurring problem: dependency holds

Checked on every security run by the `dependencies` skill. Add a row in the same PR that adds a workaround or
accepts an unfixed finding. When a hold clears, the PR that removes the workaround moves its row to Cleared with
the date and PR.

## Open
| Hold | Since | Why | Check | When it clears |
| --- | --- | --- | --- | --- |

## Cleared
| Hold | Cleared | By |
| --- | --- | --- |
```

- **Hold**: package or image, plus the advisory id or reason.
- **Since**: the date and its source (PR, or `owner/repo@sha`).
- **Why**: why there is no fix, or why the workaround.
- **Check**: one runnable command that shows whether upstream fixed it (`gh api`, `go list -m -u`,
  `bun pm view`, `trivy image`, `apt-cache policy` in the image).
- **When it clears**: the exact file and lines to remove or change (the override, `--replace`, `apt-get` step,
  pin). A hold with no workaround still gets a row: `nothing to remove; rescan`.
