# Delivery

Put the video where every reviewer can watch it without extra accounts. Link the MR/PR to it, not the other way round.

## GitLab MR

Upload to the project and paste the returned markdown into the MR body or a comment. Stills upload the same way.

```sh
T=$(glab config get token --host gitlab.com)
curl -s -H "Authorization: Bearer $T" --form "file=@demo.mp4" \
  "https://gitlab.com/api/v4/projects/<namespace>%2F<project>/uploads" | jq -r .markdown
# → ![demo](/uploads/<hash>/demo.mp4)
```

- `glab` keeps an OAuth token, so send `Bearer`. `PRIVATE-TOKEN` returns 401.
- `glab api -F file=@…` returns 400 on this endpoint; use curl.
- If the token is empty, glab stored it in the keychain:
  `security find-generic-password -s glab:gitlab.com:token -w`. Strip the `go-keyring-base64:` prefix and base64-decode
  the rest.

## GitHub PR

The API has no attachment upload. Ask the user to drag the mp4 into the PR description, or commit it on the branch
(see below) and link the blob.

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
