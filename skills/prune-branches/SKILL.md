---
name: prune-branches
description: Clear dead git branches — local, remote and worktree-held — across one or many repos in a single reviewed table, keeping anything with unmerged work. Use when asked to clean up, prune or delete branches, merged branches, or stale PR checkouts.
---

# Prune branches

One pass, one table, one approval per batch, covering every repo in scope. The user should never have to say "do the
same in the next repo".

## Scope

The current repo, or "all" meaning every local checkout the home `AGENTS.md` points at. Run `git fetch --prune` in each
first.

## Steps

1. **Classify.** For every local and remote branch other than the default branch, assign exactly one class:
   - **merged**: `git branch --merged origin/<default>` lists it, or its PR merged
     (`gh pr list --state merged --head <branch>`). The PR check catches squash and rebase merges.
   - **closed**: its PR was closed without merging.
   - **gone**: its upstream was deleted, and it has no commits beyond what was pushed.
   - **checkout**: a local copy of someone else's PR branch.
   - **live**: an open PR, or commits that exist nowhere else. Never offered for deletion.

   Mark a branch checked out in any worktree (`git worktree list`) as **held**. Done when every branch has a class.

2. **Present.** One table across all repos: repo, branch, class, last commit date, PR URL, held. Put `closed` and
   `gone` branches with unpushed commits in their own section, showing what would be lost (`git log
   origin/<default>..<branch> --oneline`). Ask for one approval, which may exclude rows. Repos the home `AGENTS.md`
   marks as public or shared get their own approval line for remote deletes.

3. **Delete.** For approved rows, remove a held branch's worktree first (only if it is clean), then delete the local
   branch and the remote branch (`git push origin --delete`). Record each failure and continue.

4. **Report.** Counts per repo, failures with the reason, and the live branches left. Done when a re-run of step 1
   offers nothing that was approved.
