# Topics

Each topic: probe, choices (recommended first), file. Files are `Key: value` lines. Defaults are what the skill does with no file.

## setup-project (global)

Probe: `ls ~/.claude/skills`; `~/.claude/docs/agents/setup-project.md`.

- `Registry:` the name of the skill that wires a project into the user's own lists (a pointer in a home repo, schedules, a portfolio), or `none`. Ask whether such a skill exists; name it if it does. Default `none`.
- `Attribution guard:` `on` or `off`; see [guards.md](guards.md). Recommend `off` unless the user says they keep AI attribution out of commits.

## forge (repo)

Probe: `git remote -v`.

- `Forge:` `github` (host github.com, uses `gh`), `gitlab` (`glab`), or `none` (no remote). Read by `prove-it` (where the video goes) and `dependencies` (PR or MR, CLI).

## pr (global)

Probe: `command -v eel`, else `command -v bunx` or `command -v npx` (eel runs as `@keonik/eel`).

- `Diagram check:` `eel` if eel is available (on PATH, or through `bunx`/`npx`), else `text-tree` (no Mermaid; use trees). Wanted but not on PATH: `bunx @keonik/eel` needs no install; to install, `npm i -g @keonik/eel`, `cargo install eel`, or a release binary. Default with no file: check with `eel` if it is available, else a text tree.
- `Evidence:` `screenshots`, `video` (via `prove-it`) or `tests`; the tier `pr` leads with. Default `screenshots`.

## prove-it (global)

Probes: `command -v ffmpeg vhs`; `ffmpeg -filters | grep -w ass`; the repo's Playwright version.

- `FFMPEG:` a build with the `ass` filter (path, global file only). None: `brew install ffmpeg-full` on macOS, the distro package on Linux.
- `Browser recorder:` `page.screencast` (Playwright 1.64+), else `recordVideo`.
- `Terminal recorder:` `vhs`.
- `Keep awake:` `caffeinate` on macOS, `systemd-inhibit` on Linux.
- `Delivery:` `proof-folder` (commit the cut under `proof/` on the branch, dropped before merge) or `drag` (the user drags it into the PR). Default `proof-folder`.
- `Demo identity:` the git name and path shown on screen. Default `Demo User`, `~/demo`.
- `Size:` default `1440x900`, 30 fps.

## product-demo (global)

- `Font:`, `Colors:`, `Product name:` for titles and transitions. Take them from the repo's CSS or design tokens and confirm.
- `Demo dir:` where final cuts, shot lists and raw takes are kept. Default `media/` in the repo.
- Recorder, ffmpeg, delivery and identity come from `prove-it`; don't ask again.

## explainer-clip (repo)

- `Theme:` `night`, `paper`, `terminal` or a theme file beside the manifests. Default `night`.
- `Voice:` a Kokoro voice. Default `af_heart`.
- `Clip dir:` where manifests live; renders go in `out/` under it. Default `media/clip/`.

## benchmark (repo)

- `Report dir:` where reports go. Default: beside earlier reports, else `docs/benchmarks/`.
- `Min runs:` default `5` per side.

## dependencies (repo)

Probe: `git ls-files` with the skill's detection regex; any units file; AGENTS.md or CLAUDE.md pointing at a run doc; `command -v trivy docker`; skills installed for pre-PR review.

- `Units file:` the path of the units file the probe found. Default `docs/agents/dependencies-units.md`; record it only when it is somewhere else.
- `Mode:` `safe-path` or `full`. Recommend `safe-path` for a repo that deploys to production, else `full`.
- `Validation:` the commands that prove a change, or the run doc's path. Propose what scripts and CI already run.
- `Base branch:` origin's default unless the repo says otherwise (what `DEPS_BASE` carries).
- `Test timeout:` seconds a unit's tests may run. Default `900`.
- `Image scan:` `trivy` if installed with Docker, else `none` (images are surveyed by tag only).
- `Pre-PR review:` name of the repo's review skill, else `none`.
- Risk tiers and exceptions stay in the units file; setup-project doesn't write them.

## wiki (repo)

Probe: `ls wiki/`; the forge's visibility (`gh repo view --json isPrivate -q .isPrivate`, or `glab repo view -F json` and its `visibility`); `command -v bun`; whether the repo has a user-facing product.

- `Wiki:` `on` or `off`. An existing `wiki/` settles `on`. Otherwise recommend `off`; the skill then neither seeds nor files pages.
- `Wiki dir:` default `wiki`.
- `Visibility:` `public` or `private`, from the probe. Public means pages leave out personal names, hostnames and private repo names.
- `Features page:` `required` for a user-facing product, `skip` for a library or tool.
- `Lint:` `bun` if Bun 1.2.21+ is installed, else `none`.

## delete-comment (repo)

Probe: `scripts/comments.sh`, a `bun lint` plugin or an oxlint or ESLint config with a no-comments rule, a `comment-baseline.json`; `ls docs/adr`; `.git/hooks/pre-commit` and Husky, lefthook or pre-commit config.

- `Ratchet:` `bun lint` (JS or TS repo), `bash` (any language, needs ast-grep and jq), or `none` (the skill proposes setting one up as its own PR). An existing check settles it.
- `Baseline:`, `Regenerate:` file and command, from the probe.
- `PR size:` comments per pass. Default `300`.
- `ADR words:` default `450`, or the repo's own limit.
- `Debt label:` the label for hack issues; from the issue tracker's labels, else none.
- `Pre-commit hook:` `yes` or `no`, only for the bash ratchet. Default `no`; `yes` appends to an existing hook or hook manager, never replaces one.
- Issue CLI comes from `docs/agents/issue-tracker.md` (the Matt Pocock skill); ADR folder from `adr-governs`.

## adr-governs (repo)

Probe: `docs/adr/`, `scripts/adrs.ts`, an `adrs` script in `package.json`; `command -v bun`.

- `ADR dir:` `docs/adr` unless the probe finds another. `wiki` and `delete-comment` read it too.
- `Superseded dir:` default `docs/adr/superseded`. Superseded and retired ADRs move here, keeping number and file name; the lookup skips it.
- `Lookup:` `bun run adrs`, `bun scripts/adrs.ts`, or `none`. Needs Bun 1.2.21+; with no Bun, record `none` and don't offer the setup PR.

## Left per run

These stay questions or request-driven, on purpose:

- Merging, auto-merge, pushing, publishing: one-off approvals.
- `dependencies` `local-only`, scope overrides and a request overriding `Mode:`: they come with the request.
- Shot lists shown before recording (`prove-it`, `product-demo`), the audience, the beats, and "ask if you can't list every beat".
- `benchmark`'s question, contenders, and loading a shared server.
- `delete-comment`'s scope argument and `wiki`'s ADR-or-wiki call: judgement on the case at hand.
- Derived, never asked: ecosystem (lockfiles), pinned runtime (`bun-pin.sh`), commit type (the repo's release config), attribution (the repo's policy), comment directives (the repo's linters).
