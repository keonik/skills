# GitHub Actions

Every `uses:` in `.github/workflows/*.y*ml` and in composite actions (`action.y*ml`). Run from the repo root.

## Survey

- List every ref: `git grep -nE '^\s*(-\s*)?uses:' -- '.github/workflows/*.yml' '.github/workflows/*.yaml' '**/action.yml' '**/action.yaml'`.
  Sort each into:
  - **action** `owner/repo[/path]@ref`: survey and pin below.
  - **reusable workflow** `owner/repo/.github/workflows/<file>.yml@ref`: flag it. It runs with the caller's
    permissions, and with every secret on `secrets: inherit`. Pin it like an action.
  - **`docker://<image>`**: flag it and survey it as an image with images.md.
  - **local** `./path`: moves with the repo; skip it.
- **Pinned or not**: anything other than a 40-character commit SHA is mutable. Whoever can push to the action's
  repo can move a tag to other code. Report every unpinned ref.
- Newest release on the same major: `gh api repos/<owner>/<repo>/releases --jq '.[].tag_name'` (fall back to
  `tags` for repos without releases). Resolve a tag to its commit with
  `git ls-remote https://github.com/<owner>/<repo> 'refs/tags/<tag>^{}' 'refs/tags/<tag>'`. Take the peeled
  `^{}` line when present: for an annotated tag the plain line is the tag object, not the commit.
- Advisories, one action at a time:
  `gh api '/advisories?ecosystem=actions&affects=<owner>/<repo>' --jq '.[] | "\(.ghsa_id)\t\(.severity)\t\(.vulnerabilities[] | "\(.vulnerable_version_range) → \(.first_patched_version)")"'`.
  A SHA-pinned ref is affected when the tag in its comment is.
- Changelogs: the action's releases page. A major usually moves the Node runtime or renames inputs.

## Update

- Pin every action from another owner, `actions/*` included, to a full commit SHA with the exact tag as a
  trailing comment: `uses: actions/checkout@<40-char sha> # v4.2.2`. Name the full tag (`v4.2.2`, not `v4`),
  so people and update bots can read what is pinned. Pinning a tag to its own SHA is a no-op change; on a
  safe-path run it is safe.
- **Same major**: move to the newest tag in that major; change the SHA and the comment together. That's part
  of the security run and the upgrade run.
- **Major** (`v4` → `v5`): per policy.md, a planning issue unless it needs no workflow change, and taken when
  it is the only fix for an advisory.
- Every use of one action moves in the same commit, across every workflow and composite action.
- `docker://` refs pin by digest (`docker://<image>@sha256:<digest>`), with images.md's rules for the tag.

## Validate

- The changed workflows run green on the PR: `gh pr checks <pr> --watch`.
- A workflow that never runs on a PR (release, schedule, deploy) can't prove itself there. If it has
  `workflow_dispatch` and publishes or deploys nothing, run it on the branch:
  `gh workflow run <file> --ref <branch>`. Otherwise name it in the PR as the check a person makes on its next
  run.
- `actionlint`, when installed, catches a renamed input before CI does.
