---
type: decision
summary: "dependencies scripts: why bun-pin.sh ignores a missing pin site, validate.sh shims bun and defaults to bun lint."
status: active
date: 2026-12-19
---

# dependencies script quirks

Reasons that were comments in `skills/dependencies/scripts/` and are too small for an ADR. Claims are as of
2026-12-19 at `keonik/skills@dd45fe1`.

- **`bun-pin.sh` ends every pin lookup with `|| true`.** The script runs under `set -euo pipefail`, and a pin site
  that isn't there (no Dockerfile, no workflow, no `.bun-version`) makes `git grep` or `grep` exit non-zero. Without
  `|| true` that would end the caller before the next pin site is tried, so the lookup would never reach its
  fallback to the local Bun.
- **`validate.sh` puts a symlink called `bun` first on `PATH`.** `bunx bun@<pin>` may resolve to a binary named
  `bun.exe`, and the gates call plain `bun`, so a shim called `bun` is needed. The script then fails with "could not
  put bun … first on PATH" if the shim's version differs from the pinned one.
- **`validate.sh` falls back to `bun lint --no-script` when the project names no linter.** Bun 1.5 ships a linter
  ([docs](https://bun.com/docs/lint)), as it ships `bun fmt`, `bun check` and `bun test`, so no outside linter is
  needed. *Superseded 2026-12-20:* the earlier claim, as of 2026-12-19, was "validate.sh falls back to `bunx oxlint`.
  Bun has no linter yet. Switch the fallback to `bun lint` when Bun ships one." It shipped in Bun 1.5.0.

Other reasons for these scripts are in `skills/dependencies/references/bun.md`: the pinned Bun over a local canary,
the refusal to run with a root `.env`, and why a conflicted `bun.lock` is resolved mechanically while a conflicted
manifest stops for a human. The reasons `drift.ts` skips peer ranges and manifests outside the workspace globs
are pinned by `skills/dependencies/scripts/drift.test.ts`.
