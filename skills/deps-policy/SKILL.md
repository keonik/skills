---
name: deps-policy
description: Shared rules for dependency upgrade and security runs in any ecosystem — when a run is done, how deep to validate each package (tier scale), what goes in one PR, how majors and CVEs are handled, and how to compare against main without fooling yourself. Use with an ecosystem skill (deps-bun, deps-go, deps-python-uv, deps-images) whenever upgrading dependencies, clearing advisories, or planning an upgrade sweep. The project's units file lists which ecosystem skill covers which part of the repo.
---

# Dependency policy

The rules every ecosystem skill follows. The ecosystem skill says *how* (commands, lockfiles, overrides);
this says *what counts as done* and *how much proof*. The project's **units file** (the one its AGENTS.md
names, e.g. `.workflow/automations/deps/units.md`) says *where*, and stays thin and deps-only: base branch, mode, a table of units (paths → ecosystem skill → which validate steps),
tiers, repo rules and PR conventions. It lists every ecosystem the repo has, so it needs no "no Go here" lines. The validate steps
themselves (install, build, test, run, smoke, image) live in the repo's AGENTS.md under **Run and validate**,
which the units file names by step; validation commands always come from there, never from these skills.

## Running a job

**deps-run** runs either job on a repo from its units file, in **full** mode (the rules below) or
**safe-path** mode (only mechanical, same-major changes; the rest escalates).

## Two jobs, no overlap

- **Security run** (daily): every advisory, at any severity, with a published fix ends up in an open PR (an MR on GitLab; "PR" below means either).
- **Upgrade run** (weekly, after that day's security run): everything else. It skips anything an open
  security PR already moves.

## Done

An upgrade run is done when every ecosystem's outdated survey shows only versions held by a release-age gate
and majors that have a planning issue. A security run is done when every fixable advisory is in a PR and every
unfixable one is reported (see below). Re-run the survey on the PR branch before reporting done.

## Dry run

A dry run is an audit: follow **deps-audit**, which surveys and reports without changing anything.

## Tiers: how much proof a bump needs

| Tier | Package kind | Floor (after the done-gate: format, lint, typecheck, build, lockfile checks) |
|---|---|---|
| 0 · Tooling/types | linters, formatters, compilers, type packages, build and test runners | done-gate only |
| 1 · Pure logic | routers, validators, ORMs, DB drivers, date/geo/math, shared code | + unit tests of **every** unit that imports it |
| 2 · UI / render | UI and component libraries, CSS, state/data-fetching libs, canvas/WebGL/map renderers, charts, diagrams | + e2e against a main baseline + before/after screenshots of what it renders |
| 3 · AI behaviour | LLM SDKs, agent frameworks, embedding/model libs | + an eval pass-rate over N runs (state N); deterministic output (embeddings) can be compared vector-for-vector instead |

Take the higher tier when unsure. When no automated suite covers what a package touches, add the test in its
own commit before the bump, passing on the old version; if you can't, say so in the PR. A tier 3
bump whose evals can't run where the job runs is held back: list it in the PR with the eval a person must run.

**Effort** (read the changelog of every release the bump crosses, not only the newest; on 0.x each minor is
a major): *trivial* (fixes and additions), *moderate* (deprecations, config or peer changes), *breaking*
(removed APIs, behaviour changes). Typecheck can't see lookups by string name (`icons[name]`, a registry keyed
by name): on a major, grep for them and check every name still exists.

Typecheck also can't see a library that owns database tables or routes (an auth library, a job queue): even
a minor can add a required column or change its base path. Diff its declared schema between the versions, and call its routes at the path production
serves, not through a dev proxy that rewrites it.

**Overrides.** A build can't see an override (or constraint) that forces a version across the major its
parent declares (`^7` forced to 8). The parent still calls the old API. Read how it calls the package
(callbacks or promises, sync APIs, `require` of an ESM-only release, removed exports), then run the code path
that uses it. If you can't run that path, escalate the override. A **global** override that crosses a major
or a 0.x minor moves every consumer. List each one in the lockfile, and put each consumer with the exact
command run against it (a build, a migration CLI) in the PR body.

## What goes where

- **All minors and patches, every tier: one PR**, one package (or family that moves together) per commit,
  each validated at its tier in this run. Nothing is deferred to "later this week". A family is anything
  that must match to work: `react` and `react-dom`, a CLI and the CI action that drives it, a library and its
  plugins.
- **Majors that need no code change** (typically dropping old runtime versions the project doesn't use, or
  removing a dependency nothing imports): same PR, own commit, validated at tier. A removal greps the name
  across the whole repo first: code, scripts, docs, and the units file's tier lists. Name in the PR any
  package whose hoisted version shifts as a result. One PR means one lockfile
  and no merge-order conflicts between deps PRs.
- **Majors that need code changes** to catch up with the changelog: a planning issue, no code. That's a team
  discussion first. The issue names the files the breaking changes hit, the effort, the validation needed,
  and what blocks or is blocked by it.
- **Can't be validated by an agent** (data migrations, live external clients, import pipelines): planning
  issue naming the check a human must run.
- **A bump that fails validation gets fixed** in the same PR: the smallest change that brings the code in line,
  no casts. It leaves the batch only if the fix needs a design decision, and then as a planning issue. A
  formatter bump gets its reformat; rules a linter bump promotes to errors go to warn, with an issue for the
  hits.

## Security

- Audit at **every severity**, not only moderate and above.
- **A fixed release exists → take it**, even when it's inside a release-age gate (a known CVE does not wait),
  and even when it needs a major, the package's own or the parent's that pins it. Make the smallest change that
  keeps behaviour, in its own PR, validated at tier. The "majors need discussion" rule doesn't apply.
- **No fixed release** → check whether the project's code reaches the vulnerable API (grep it). Report it either
  way; if reachable, open an issue to remove or replace the package. Re-check every run.

## Comparing against main honestly

- Run the branch and its main baseline **under the same conditions**: same runtime version, same env files
  (or none), same test command. Different conditions produced a fake "regression" of 1,600 tests once.
- Compare failures **by name**, not by count: a branch passes when it adds no failing test main doesn't have.
- e2e: each side gets its own app instance and its own database. Never run other tests against a shared
  database during an e2e run; a dropped connection kills the server and fakes failures. Re-run new failures
  once in isolation before calling them real. `scripts/e2e-fails.ts` turns a Playwright JSON report into a
  sorted failure list for `comm`.
- Screenshots: shoot both sides on fresh, identical data, before any e2e run writes to them.
- Each run writes screenshots and reports to its own fresh directory: a reused one mixes in another run's files.

## PR hygiene

- Read the lockfile diff: every version that moves is one you meant, a family moves together, and a
  downgrade has a stated reason. A lockfile format change (its version field) from a newer tool is expected:
  name the tool and version that wrote it in the PR body, so it doesn't read as a hand edit.
- Diff the override (resolution, constraint) block against the base. Every existing entry you removed or
  reshaped needs a reason in the PR body. Turning `"svgo": "^4.0.2"` into a nested object drops its floor
  unless you keep it. Keep each floor you didn't mean to move.
- Bring an open deps PR up to date with main before re-validating (lockfile conflicts are mechanical; manifest
  conflicts usually mean main already moved the package).
- Auto-merge after a push: GitHub keeps it armed for pushes from someone with write access; re-arm it only
  with `gh pr merge --auto`, which waits for checks. GitLab clears it: say so on the MR, and leave re-arming to
  a person, since `glab mr merge` merges at once and skips the pipeline.
- If any commit changes code (not only manifests and lockfiles), run the repo's pre-PR review skill, if any,
  before opening it.
- Write PR and issue bodies to a file (`gh pr create --body-file <file>`, `glab mr create --description
  "$(cat <file>)"`), then check the body landed (`gh pr view` / `glab mr view`): a heredoc piped into a
  command that also reads stdin can arrive empty.
- Follow the repo's attribution policy in commits and PR descriptions. Reference issues the way the units file says
  (some repos forbid closing keywords so a person verifies before closing); with no issue to reference, leave the line out rather than inventing one.
