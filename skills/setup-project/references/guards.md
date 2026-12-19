# Guards

A guard is a local git hook that stops a mistake before it leaves the machine. It lives in `.git/hooks`, so nothing is committed
and nobody else gets it. Every guard is opt in: install it only where the topic below is `on`.

## Attribution guard

Topic: `Attribution guard:` in `docs/agents/setup-project.md` (global), `on` or `off`. Default `off`.

`scripts/pre-push-no-ai-attribution` is a `pre-push` hook. It refuses a push when an unpushed commit message or added line carries
AI attribution: a `Co-Authored-By`, `Co-Developed-By` or `Signed-Off-By` trailer naming a model or tool; an `Assisted-By`,
`Generated-By` or `Claude-Session` trailer; "generated, written or built with, by or using" a model; the 🤖 footer. A bare model
name in code, such as "uses Claude", passes.

Install into the repos the user names:

```sh
scripts/install-guard <repo>...
scripts/install-guard --remove <repo>...
```

It copies the hook into the repo's shared git directory, so every worktree gets it. It skips a repo with its own `pre-push` hook
and a repo that sets `core.hooksPath` (Husky), and says so; install there by hand. `git push --no-verify` skips it, so it catches
slips and does not stop a deliberate bypass. Re-run the installer to update a copy it installed.
