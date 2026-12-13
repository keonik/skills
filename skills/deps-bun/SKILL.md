---
name: deps-bun
description: Survey, audit, upgrade and validate dependencies in a bun project or bun workspace monorepo (a bun.lock at the root) — outdated and drift surveys across every workspace, bun audit, catalog and overrides mechanics, minimumReleaseAge, patchedDependencies, bun.lock merge conflicts, and a done-gate that compares tests with main. Use for any dependency update, CVE fix or upgrade sweep in a bun repo; not for npm/pnpm/yarn lockfiles. Follow deps-policy for what counts as done and how deep to validate.
---

# Dependencies in a bun project

Mechanics only. **deps-policy** decides scope, tiers and what's done; the project's Run and validate steps
supply the gate commands. Run everything from the repo root.

## Use the project's Bun, not yours

Run on the version the project pins: `bunx bun@$(bash scripts/bun-pin.sh) …` (its header says where it
looks). A local binary may be a canary that behaves differently from CI and production. The scripts here do
this themselves. Every pin site (each Dockerfile, CI, `@types/bun`) moves in one commit: when they disagree, CI
and production run different Buns and nothing says so. The pinned Bun, or a nested override, can raise
`bun.lock`'s `lockfileVersion`; an older Bun then fails `--frozen-lockfile`, so every pin site must be on a
Bun that reads it. A version the pinned Bun didn't write means the run used the wrong Bun.

## Survey

- `bun outdated --filter='*'`: every workspace. Bare `bun outdated` covers the root only and hides stale
  workspace copies. A `*` marks a newer release than the one shown that `minimumReleaseAge` is holding back:
  Update and Latest are what the gate allows, and `--minimum-release-age=0` shows what is held. In a repo of
  exact pins, Update always equals Current: read Latest as the target. A row whose Update already fits the
  declared range is a lockfile-only gap: `bun update <pkg>` closes it with no manifest edit.
- `bun scripts/drift.ts`: deps declared in ≥2 workspaces at different ranges. Converge each, preferably into
  the root `catalog`.
- `bun audit --json`: every severity. A 5xx or network error from the registry is an outage, not a clean
  result: retry it. As a table:
  `bun audit --json | jq -r 'to_entries[] | .key as $k | .value[] | "\(.severity)\t\($k)\t\(.vulnerable_versions)"' | sort`;
  `bun why <pkg>` for who pulls it in and at what range.
- Changelogs: `bun info <pkg> repository.url` → GitHub releases or `CHANGELOG.md`; `bun info <pkg> versions`
  and `bun info <pkg> time` for the span and release dates.
- Imports: `git grep -lE "from ['\"]<pkg>(/[^'\"]*)?['\"]"` across the workspaces, then `git grep -l <pkg>`
  for CSS `@import`, configs and scripts. A dependency with no importer is a removal, not an upgrade.

## Update

- **Catalog dep** (`"catalog:"` in a workspace): edit the version in the root `catalog`/`catalogs` once.
- **Workspace dep**: edit its `package.json` range; `bun update <pkg>` alone touches only the root manifest
  (`--filter=<ws>` or `-r` to reach workspaces; both re-lock far more than the one package, so prefer editing
  the range and running `bun install`).
- Edit ranges with a text edit (sed, an editor), then install: `bun add` and a JSON parse-and-stringify both
  reformat the whole manifest.
- Raise the declared floor to the new version, so a re-lock can't fall back.
- **Transitive** dep whose fix is inside its parent's range: `bun update <pkg>` re-locks it, lockfile only.
- **Transitive** dep pinned by a parent: first try bumping the parent within its range; else an override,
  naming the parent in the PR. An override outranks `bun update`: on an advisory for a package that already
  has one, raise the override itself to the fixed version (`bun update <pkg>` reports success and changes
  nothing). Scope it to the parent (`"overrides": {"<parent>": {"<dep>": "<ver>"}}`) so other consumers keep
  their own copy; a flat override moves every copy (`bun why <dep>` lists them). Scoping a key that already
  holds a version replaces it: `"svgo": "^4.0.2"` becomes `"svgo": {".": "^4.0.2", "<dep>": "<ver>"}`. An
  override across the parent's declared range (e.g. katex 0.18 under a parent that allows ^0.16) is a risk:
  prefer the parent's next version that allows it, even if that's a major; else prove it by deps-policy's
  **Overrides** rule. Never let an override move a copy down a major (nanoid 4 → 3): target the fixed release
  on or above that copy's line.
- Then `bun install && bun dedupe`, and check `bun dedupe --check` and `bun install --frozen-lockfile`. If main
  itself fails `bun dedupe --check`, dedupe it in its own first commit so the churn isn't blamed on a bump.
- `minimumReleaseAge` in `bunfig.toml` holds back new releases: list them as deferred. For a CVE fix inside the
  window: `bun install --minimum-release-age=0`, then confirm the frozen install.
- **`patchedDependencies`** keys and patch file names carry the exact version. On a bump, first install without
  the patch and run the test that covers the patched behaviour: if upstream fixed it, drop the patch. Otherwise
  rename the key and file to the new version and confirm it still applies.
- A workspace that builds from its own `package.json` without the lockfile (e.g. a Docker image that runs
  `bun install --production`) only moves when its own ranges do. Audit it on its own: copy its `package.json`
  to a scratch dir, `bun install --lockfile-only`, then `bun audit --prod` there.
- **Playwright**: `bun install` never fetches browsers, so a bump needs them installed again wherever tests or
  jobs run (CI, images, cron hosts). Use the locked CLI, `bun node_modules/playwright/cli.js install
  chromium`: `bunx playwright` fetches the latest release, and the `.bin` shim needs `node` on PATH.
- `node_modules` can lag the lockfile after switching branches (`bun install` says "no changes" with an old
  version still linked): `bun install --force` before trusting a test result.
- Peer ranges in published packages (`"vitest": ">=4"`) are compatibility statements, not drift. Leave them alone.

## Validate

`bash scripts/validate.sh --gate '<cmd>'... <dir>...` runs the following (set `DEPS_BASE=<branch>` when PRs
target a branch other than `main`; `sync-main.sh` reads it too; `--dry-run` prints all of it and runs none):
- The project's own format check, lint and typecheck: a script by its usual name (`format:check`, `lint`,
  `typecheck`…), else the tool its config names (Biome, ESLint, oxfmt, oxlint), else `bun fmt --check`, `oxlint` and
  `bun check`. Format is checked on changed files only, never written.
- Then each `--gate` (build and the like, from Run and validate), `bun dedupe --check` and a frozen install.
  A gate that fails on the base branch too is a warning, not a failure.
- Then the tests of each named dir, on this branch and on `origin/main` in a scratch worktree (cached per main
  commit). Failures are compared by name, from JUnit reports.

It refuses to run with a root `.env`: bun loads it into every test process, so the baseline would test
different code. Tier 2 and 3 checks are project-specific (Run and validate holds them).

## Lockfile conflicts

`bash scripts/sync-main.sh` merges `origin/main`. A conflicted `bun.lock` is resolved by taking main's and
re-resolving this branch's manifests on top (`bun install && bun dedupe`). A conflicted manifest stops it for you:
usually main already moved that package, so take main's newer range. Re-validate after.
