# Topics

Each topic: probe, question (recommended answer first), file. Files are `Key: value` lines.

## pr (global by default)

Probe: `command -v eel`.

- **Diagram checker** (`Diagram check:`): `eel` if installed, else `none`. If missing, offer to install (`cargo install eel` or the
  GitHub release) or `text-tree` (no Mermaid; use trees).
- **Evidence** (`Evidence:`): `screenshots` (default), `video` (via `prove-it`) or `tests`. The tier the `pr` skill leads with.

## prove-it (global by default)

Probes: `command -v ffmpeg vhs`; `ffmpeg -filters | grep -w ass`; `ls node_modules/.bin/playwright`.

- **ffmpeg** (`FFMPEG:`): a build with the `ass` filter. None found: `brew install ffmpeg-full` on macOS, the distro package on
  Linux. Record the binary path only in the global file.
- **Browser recorder** (`Browser recorder:`): `page.screencast` (Playwright 1.64+), else `recordVideo`.
- **Terminal recorder** (`Terminal recorder:`): `vhs`.
- **Keep awake** (`Keep awake:`): `caffeinate` on macOS, `systemd-inhibit` on Linux.

## product-demo (global by default)

- **Brand** (`Font:`, `Colors:`, `Product name:`): for titles and transitions. Take them from the repo's CSS or design tokens
  and confirm.
- Recorder and ffmpeg come from the `prove-it` topic; don't ask again.

## dependencies (repo)

Probe: `git ls-files` with the skill's detection regex; any `units.md`; AGENTS.md or CLAUDE.md pointing at a run doc.

- **Mode** (`Mode:`): `safe-path` or `full`. Recommend `safe-path` for a repo with production deploys, else `full`.
- **Validation** (`Validation:`): the commands that prove a change, or the run doc's path. Propose what scripts and CI already run.
- **Base branch** (`Base branch:`): origin's default unless the repo says otherwise.
- Risk tiers and exceptions stay in the units file; setup doesn't write them.

## wiki (repo)

Probe: `ls wiki/`; `gh repo view --json isPrivate -q .isPrivate`; `command -v bun`.

- **Wiki** (`Wiki:`): `on` or `off`. Settled `on` by an existing `wiki/`. Otherwise recommend `off`; the skill then neither seeds
  nor files pages.
- **Visibility** (`Visibility:`): `public` or `private`, from the probe. Public means pages leave out personal names, hostnames
  and private repo names.
- **Lint** (`Lint:`): `bun` if Bun 1.2.21+ is installed, else `none`.

## delete-comment (repo)

Probe: `scripts/comments.sh`, an oxlint config with a no-comments rule, a `comment-baseline` file; `ls docs/adr`.

- **Ratchet** (`Ratchet:`): `oxlint` (JS or TS repo with oxlint), `bash` (any language), or `none` (then the skill proposes setting
  one up as its own PR). Settled by an existing check.
- **Baseline** and **Regenerate** (`Baseline:`, `Regenerate:`): file and command, taken from the probe.
- Issue CLI comes from the issue tracker file the Matt Pocock skill writes (`docs/agents/issue-tracker.md`); ADR folder from `adr-governs`.

## adr-governs (repo)

Probe: `docs/adr/`, `scripts/adrs.ts`, an `adrs` script in `package.json`; `command -v bun`.

- **ADR folder** (`ADR dir:`): `docs/adr` unless the probe finds another.
- **Lookup** (`Lookup:`): `bun run adrs`, `bun scripts/adrs.ts`, or `none`. Needs Bun 1.2.21+; with no Bun, record `none` and don't
  offer the setup PR.
