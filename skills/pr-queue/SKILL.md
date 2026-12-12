---
name: pr-queue
description: Work the queue of open PRs and issues across one or many repos — what needs review, what's red, what conflicts, what order to merge in — then rebase the stale ones and keep going as merges land, checking GitHub yourself instead of waiting to be told. Use when asked "what's waiting on me", "what's next", "what order should these merge", to catch up conflicted PRs, or when the user says something merged.
---

# PR queue

The user's time goes on reviewing and merging. The agent handles the rest: finding what is waiting, putting it in
order, keeping branches mergeable, and noticing merges on its own. GitHub is the source of truth. Read state with
`gh` every time and never rely on what was true earlier in the chat.

## Scope

Default to the current repo. "All my repos" means every repo the home `AGENTS.md` points at that has a GitHub remote.

## Steps

1. **Survey.** For each repo in scope, list open PRs with author, draft state, CI rollup, mergeable state, review
   decision and base branch, and list issues opened or updated since the last survey (or the last 7 days). Note any
   PR whose base is another open PR: that is a **stack**. Done when every open PR has a row.

2. **Order.** Sort into lanes:
   - **Ready**: green, mergeable, approved or needing only the user's review.
   - **Fixable by agent**: behind or conflicting with base, a red check with an obvious cause, a stacked PR whose
     parent merged.
   - **Needs the user**: a decision, a secret, a failing check the agent can't reproduce.

   Within *Ready*, give a merge order: stack parents first, then PRs that others conflict with, then the smallest
   diffs. Print one table per lane with full PR URLs, so links work outside the current repo.

3. **Catch up.** For each *Fixable* PR, update its branch from base (rebase or merge, matching how the repo already
   does it), resolve conflicts by reading both sides' intent, run the repo's checks locally, and push. A conflict
   whose resolution changes behaviour moves to *Needs the user* with both sides quoted. Done when every *Fixable* row
   is green on CI or has moved lanes with a reason.

4. **Follow merges.** When the user says something merged, or before reporting progress, re-survey: confirm the
   merge in `gh`, then pull base, delete the merged branch locally and remotely, and update any PR stacked on it.
   Then return to step 2. Report only what changed since the last table.

## Rules

- Merge only when the user says to, naming the PRs or the lane.
- Keep a PR's scope: catching up means base changes plus conflict fixes, nothing new.
