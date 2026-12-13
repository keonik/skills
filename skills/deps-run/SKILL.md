---
name: deps-run
description: Run a scheduled dependency job on one repo — the security run (clear advisories) or the upgrade run (minors and patches) — from the repo's units file, in safe-path or full mode, ending in one MR plus an escalation list. Use when an automation or a person asks to run deps-security or deps-upgrades, or to clear CVEs with an MR.
---

# Dependency run

One job on one repo, start to finish. The repo's **units file** (conventionally `.workflow/automations/deps/units.md`; the repo's AGENTS.md or
the automation prompt names it) says where: base branch, mode, units and which validate steps each needs,
tiers, MR conventions. The steps themselves are in the repo's AGENTS.md under **Run and validate**.
**deps-policy** holds the rules; the ecosystem skill each unit names holds the commands. Two jobs:

- **security**: every advisory with a published fix.
- **upgrades**: every outdated minor and patch; a major goes to the escalation list as a planning issue.

## Modes

The units file names the mode; a person's request can override it.

- **safe-path**: make only changes that pass a mechanical test, and escalate everything else. Built for
  unattended runs and smaller models. A change is **safe** when it is one of:
  1. a direct dependency raised to the fixed or newer version **in the same major**: raise the range floor
     (`^4.6.2` → `^4.6.7`) or, for an exact pin, the exact version;
  2. a transitive dependency whose fixed version already satisfies its parents' declared ranges:
     `bun update <pkg>` (lockfile only, no manifest change);
  3. an image tag on the same line (`oven/bun:1.4.4` → `1.4.5`), with every other pin of that runtime (CI,
     `@types/bun`) in the same commit.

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
   (`bun install --frozen-lockfile`) on the runtime the units file names. Check: `git status` in the worktree
   is clean and on the new branch.
3. **Survey.** Run deps-audit steps 3 and 4 for every unit. Drop rows that an open MR already moves
   (`glab mr list --search deps` / `gh pr list --search deps`, then read its diff). Check: a list where every row has package, unit,
   installed → target, advisory id (security job), and a class: *safe 1/2/3* or *escalate* with the reason.
4. **Apply the safe rows**, one package family per commit, then `bun install && bun dedupe`. Commit message:
   `chore(deps): <package> <old> → <new> (<advisory ids, or "patch"/"minor">)`.
5. **Validate** each touched unit with its steps from Run and validate. If one fails, revert the newest
   commit, move that row to escalate with the failing output's first error, and validate again. Check: every
   step exits 0 on the branch (or the branch has no commits left).
6. **Re-survey on the branch.** Check: no safe row is still listed; every row still listed is on the
   escalation list.
7. **Hand off.**
   - No commits: no MR. Report the escalation list only.
   - `local-only` (the request says so): write the MR description to `<scratch>/<repo>-<job>.md`, keep the
     branch, and stop there.
   - Otherwise: `git push -u origin <branch>` and
     open the MR with the repo's forge CLI (`glab mr create --target-branch <base> --remove-source-branch`,
     `gh pr create --base <base>`), with the title and `Refs` line the units
     file gives. Stage explicit paths only. No AI attribution in commits or the MR.

   The MR description has three parts: **Changes** (package, unit, old → new, advisory, safe kind),
   **Escalated** (package, unit, why, suggested fix path), and **Validation** (the command and its result).
8. **Report**: the MR link or description file, counts fixed and escalated, and the escalation list.
