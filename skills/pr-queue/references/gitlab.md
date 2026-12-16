# GitLab equivalents

Run these inside the repo, so `glab` fills in `:id`. Read fields from `glab api`; `glab mr list` leaves several out.

## Survey

```sh
glab api --paginate --output ndjson "projects/:id/merge_requests?state=opened&per_page=100&with_merge_status_recheck=true"
glab api "projects/:id/merge_requests/<iid>?include_diverged_commits_count=true"
glab api --paginate --output ndjson "projects/:id/merge_requests/<iid>/diffs?per_page=100"
glab api "projects/:id/merge_requests/<iid>/closes_issues"
```

The list leaves out the pipeline and how far behind base an MR is, so fetch each open MR once with the second command.

| Step says | GitLab |
|---|---|
| base, head ref, head commit | `target_branch`, `source_branch`, `sha` |
| draft, author | `draft`, `author.username` |
| mergeable state | `detailed_merge_status`. `unchecked`, `checking` and `preparing` mean not worked out yet: fetch it again |
| conflicts | `has_conflicts`, or `detailed_merge_status` of `conflict` |
| behind base | `diverged_commits_count` above 0. It blocks a merge only when the status is `need_rebase` |
| CI rollup | `head_pipeline.status`, only when `head_pipeline.sha` equals `sha`. `null` means no pipeline |
| files changed | `new_path` and `old_path` from `diffs` |
| which check failed | `projects/:id/pipelines/<id>/jobs`. Skip jobs with `allow_failure` |
| linked issues | `closes_issues`, then "Closes #N" in the body. It can be empty for an MR into a non-default branch |

## Lanes

- **Ready**: `mergeable`, or `ci_still_running` with nothing failed.
- **Needs the user**: `not_approved`, `discussions_not_resolved`, `requested_changes`, `draft_status`, a pipeline waiting
  on a manual job, or a release MR.
- **Fixable by agent**: `conflict`, `need_rebase`, or `ci_must_pass` when the fix is in scope.

## Catch up and follow merges

- Update branches locally, as step 3 says. `glab mr rebase` rewrites the branch on the server, so any checkout of it goes
  stale.
- Check the branch isn't checked out in another worktree (`git worktree list`) before you push to it. Someone may be
  working there.
- Confirm a merge with `state` of `merged`. GitLab may already have deleted the branch, so a failed remote delete is fine.
- Retarget a stacked MR with `glab mr update <iid> --target-branch <base>`. GitLab often does this itself when the parent
  merges and its branch is deleted, so check first.
