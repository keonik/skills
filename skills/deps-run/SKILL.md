---
name: deps-run
description: Run a scheduled dependency job on one repo — the security run (clear advisories) or the upgrade run (minors and patches) — from the repo's units file, in safe-path or full mode, ending in one PR plus an escalation list. Use when an automation or a person asks to run deps-security or deps-upgrades, or to clear CVEs with a PR.
---

# Dependency run

One job on one repo, start to finish. The repo's **units file** (the one its AGENTS.md names) says where, and its validate steps live in
**Run and validate** (both defined in deps-policy). **deps-policy** holds the rules; the ecosystem skill each unit names holds the
commands. Two jobs:

- **security**: every advisory with a published fix.
- **upgrades**: every outdated minor and patch; a major goes to the escalation list as a planning issue.

## Modes

The units file names the mode; a person's request can override it.

- **safe-path**: make only changes that pass a mechanical test, and escalate everything else. Built for
  unattended runs and smaller models. A change is **safe** when it is one of:
  1. a direct dependency raised to the fixed or newer version **in the same major**: raise the range floor
     (`^4.6.2` → `^4.6.7`) or, for an exact pin, the exact version;
  2. a transitive dependency whose fixed version already satisfies its parents' declared ranges, re-locked
     with the owning ecosystem skill's command (bun: `bun update <pkg>`), lockfile only, no manifest change;
  3. an image tag on the same line (`oven/bun:1.4.4` → `1.4.5`), with every other pin site of that runtime
     (the ecosystem skill lists them) in the same commit.

  Everything else **escalates**: a major, an override, a parent bump, any code change, a tier 3 package, a
  safe change that fails validation, and anything you are unsure of. Escalating is the correct outcome for
  these, not a failure: a person or a larger model picks them up from the list.
- **full**: deps-policy as written, including security majors, overrides and code fixes.

## Steps

Each step ends on its check. Work only inside the run's worktree; leave `git stash` and the main checkout alone.

1. **Read the units file and the Run and validate section it points to.** Check: you can state the base
   branch, mode, job, and each unit's skill and the exact commands of its validate steps.
2. **Make the worktree.** `git fetch origin <base>`, then
   `git worktree add -b chore/deps-<job>-<YYYY-MM-DD> <scratch>/<repo>-<job> origin/<base>`, and install frozen
   on the runtime the project pins, both as the ecosystem skill says (bun: `bun install --frozen-lockfile`). Check: `git status` in the worktree
   is clean and on the new branch.
3. **Survey.** Run deps-audit steps 3 and 4 for every unit. Drop rows that an open PR already moves
   (`gh pr list --search deps` / `glab mr list --search deps`, then read its diff). Check: a list where every row has package, unit,
   installed → target, advisory id (security job), and a class: *safe 1/2/3* or *escalate* with the reason.
4. **Apply the safe rows**, one package family per commit, then re-lock with the ecosystem skill's commands
   (bun: `bun install && bun dedupe`). Commit message:
   `chore(deps): <package> <old> → <new> (<advisory ids, or "patch"/"minor">)`.
5. **Validate** each touched unit with its steps from Run and validate. If one fails, revert the newest
   commit, move that row to escalate with the failing output's first error, and validate again. Check: every
   step exits 0 on the branch (or the branch has no commits left).
6. **Re-survey on the branch.** Check: no safe row is still listed; every row still listed is on the
   escalation list.
7. **Self-review.** Walk each risky change: an override across a major, a global override, a removal, a
   Dockerfile change. Prove overrides by deps-policy's **Overrides** rule and its override block diff (**PR
   hygiene**), a removal by **What goes where**, a Dockerfile change by deps-images. Check: each
   change has a one-line "how this was proven", and each unproven change is on the escalation list.
8. **Hand off.**
   - No commits: no PR. Report the escalation list only.
   - `local-only` (the request says so): write the PR description to `<scratch>/<repo>-<job>.md`, keep the
     branch, and stop there.
   - Otherwise: `git push -u origin <branch>` and
     open the PR with the repo's forge CLI (`gh pr create --base <base>`, `glab mr create --target-branch
     <base> --remove-source-branch`), with the title and `Refs` line the units file gives. Stage explicit
     paths only.

   The PR description has four parts: **Changes** (package, unit, old → new, advisory, safe kind),
   **Escalated** (package, unit, why, suggested fix path), **Validation** (the command and its result), and
   **Proof** (step 7's lines).
9. **Report**: the PR link or description file, counts fixed and escalated, and the escalation list.
