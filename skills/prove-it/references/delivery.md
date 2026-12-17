# Delivery

Put the video where every reviewer can watch it without extra accounts. Link the PR/MR to it, not the other way round.

## GitHub PR

The REST API has no attachment upload, so use one of these. Stills go the same way.

- Drag the mp4 into the PR description or a comment in the browser. GitHub hosts it and embeds a player. When you
  can't drive a browser, ask the user to do it.
- Once the branch has a remote, commit the cut on it under `proof/` (drop it before merge) and link `https://github.com/<owner>/<repo>/blob/<branch>/proof/demo.mp4`
  (the reviewer clicks through to play it). Embed stills inline with
  `![](https://github.com/<owner>/<repo>/raw/<branch>/proof/demo.png)`.

## GitLab MR

Upload to the project and paste the returned markdown into the MR body or a comment. Stills upload the same way.

```sh
T=$(glab auth status --hostname <host> -t 2>&1 | awk '/Token:/ {print $NF}')
curl -s -H "Authorization: Bearer $T" --form "file=@demo.mp4" \
  "https://<host>/api/v4/projects/<namespace>%2F<project>/uploads" | jq -r .markdown
# → ![demo](/uploads/<hash>/demo.mp4)
```

- `<host>` is the host in `git remote get-url origin`: `gitlab.com`, or the team's own GitLab.
- `glab` keeps an OAuth token, so send `Bearer`. `PRIVATE-TOKEN` returns 401.
- `glab api -F file=@…` returns 400 on this endpoint; use curl.

## No remote yet

Put the cut and its stills in a `proof/` folder at the repo root, link them from the PR body by relative path
(`![](proof/demo.mp4)`), and say in the hand-off that they upload when the branch gets a remote. Leave `proof/` and
`raw/` uncommitted.

## Docs

For a guide or README, commit the mp4 beside it (`media/<name>.mp4`) and embed it with `![](media/<name>.mp4)`. Keep each
file to a few MB. Raw takes, logs and test artifacts stay out of git (git-ignore the output folder); only the final cut
is committed.

## Demo reels

For a catalog of capability videos, record each one to a git-ignored output folder, then stitch short recaps into one
reel. Hand the files to the user for wherever the team keeps them.
