# Changelog

User-facing changes to these skills, newest first. Entries under **BREAKING CHANGES**, or marked **Action needed** in older ones, ask you to run something after `npx skills update -g`.

`npx skills update -g` does not install skills added since your last install, and it keeps skills that were deleted here. Re-run `npx skills add keonik/skills -g` to pick up new skills.

## [2.1.0](https://github.com/keonik/skills/compare/v2.0.0...v2.1.0) (2026-12-20)


### Features

* **adr-governs, wiki, delete-comment, setup-project:** move replaced ADRs to docs/adr/superseded and ship default settings files ([#49](https://github.com/keonik/skills/issues/49)) ([dd45fe1](https://github.com/keonik/skills/commit/dd45fe1afc00e2ce79c05ef916a6d28fe40e7d2a))


### Bug Fixes

* **delete-comment, dependencies, setup-project:** use bun lint instead of oxlint ([#52](https://github.com/keonik/skills/issues/52)) ([d921342](https://github.com/keonik/skills/commit/d9213420a1d8686e5c3a73a6a247569baa91eafc))

## [2.0.0](https://github.com/keonik/skills/compare/v1.0.0...v2.0.0) (2026-12-19)


### ⚠ BREAKING CHANGES

* **pr-queue:** run `npx skills remove -g pr-queue prune-branches`; both skills add little over a plain prompt

### Features

* **benchmark:** add a skill for fair before-and-after and A/B comparisons ([#32](https://github.com/keonik/skills/issues/32)) ([effe2c8](https://github.com/keonik/skills/commit/effe2c8dd791f9acc12be35888f7fc24694db728))
* **pr-queue:** remove the pr-queue and prune-branches skills ([8a3bfe9](https://github.com/keonik/skills/commit/8a3bfe968472a53d913abf226602a9bf3e6f3ebe))
* **pr:** check Mermaid diagrams with eel before posting them ([#31](https://github.com/keonik/skills/issues/31)) ([2462b19](https://github.com/keonik/skills/commit/2462b194d38bf917a950704d70728749bc61b919))
* **product-demo:** add a skill for customer demos, built from prove-it and from demos people sent back ([2d8c08a](https://github.com/keonik/skills/commit/2d8c08a9af0fb9b222a2f1d8e571cb124b62f569))
* **product-demo:** add a skill for customer demos, built on prove-it ([#28](https://github.com/keonik/skills/issues/28)) ([2d8c08a](https://github.com/keonik/skills/commit/2d8c08a9af0fb9b222a2f1d8e571cb124b62f569))
* **setup:** record each skill's choices once instead of asking every run ([#38](https://github.com/keonik/skills/issues/38)) ([b3fd863](https://github.com/keonik/skills/commit/b3fd8639f1b599bb14b1893d15e8731c74d202bf))
* **wiki:** keep a feature list with proof stages that demos, tests and evals work from ([#27](https://github.com/keonik/skills/issues/27)) ([1b8084c](https://github.com/keonik/skills/commit/1b8084cb326babd88a282ac203a04b85cf95d24b))


### Bug Fixes

* **adr-governs:** delete a replaced ADR unless the repo has its own rule ([#36](https://github.com/keonik/skills/issues/36)) ([3351557](https://github.com/keonik/skills/commit/3351557465bbe7de98d54127af909396a06ebc0c))
* **adr-governs:** keep ADRs to one short paragraph, under 150 words ([#34](https://github.com/keonik/skills/issues/34)) ([c20e500](https://github.com/keonik/skills/commit/c20e5008d8f1511d66f19e040ef6ed85694c6320))
* **delete-comment:** write fewer, shorter ADRs from deleted comments ([#35](https://github.com/keonik/skills/issues/35)) ([cdca7fe](https://github.com/keonik/skills/commit/cdca7fe89088c1403e7e74356989d3092f0b2c80))
* **dependencies, wiki, prove-it, setup:** stop assuming one repo's folders, forge host and product ([#45](https://github.com/keonik/skills/issues/45)) ([e28d6d5](https://github.com/keonik/skills/commit/e28d6d5afc47d3b184d68d29eb2f00035b0383dd))
* **prove-it:** keep Playwright's action labels and Chrome's grey strip out of recordings ([#42](https://github.com/keonik/skills/issues/42)) ([6675655](https://github.com/keonik/skills/commit/66756557d8aa92b35b78c11c971aa71f4917e1db))
* **pr:** read the saved diagram check choice ([#40](https://github.com/keonik/skills/issues/40)) ([0387bf2](https://github.com/keonik/skills/commit/0387bf2d6e83ec166890e12944c1694635bc7018))
* **pr:** run eel through bunx when it is not installed ([#41](https://github.com/keonik/skills/issues/41)) ([5a2dada](https://github.com/keonik/skills/commit/5a2dada3c4a802875808e17a7891179b5314bcb5))

## 2026-12-15

- `dependencies` covers Rust (Cargo) and Gradle (Android/JVM) projects: detected from `Cargo.toml`/`Cargo.lock` and `build.gradle(.kts)`, `gradle.lockfile` or a versions catalog, each with its own survey, advisory sources, pinning, update and validation steps (#26).
- `dependencies` picks the commit and PR type from the repo's release rules: a releasing type (usually `fix(deps)`) when runtime dependencies or shipped images change, `chore(deps)` only for dev-only tooling. It no longer says `chore(deps)` for everything (#26).

## 2026-12-14

- `delete-comment` works in any repo. JavaScript and TypeScript repos run the comment rule on oxlint next to whatever they lint with (Biome, ESLint or nothing). Every other language gets `scripts/comments.sh`, a bash ratchet on ast-grep and jq for Go, Python, Rust, Swift, bash and JS/TS, with an optional pre-commit hook (#22).
- `dependencies`: `validate.sh` quotes changed filenames, so a crafted one can't run as a command or pass as a formatter option, and names with spaces reach the formatter intact (#23).
- `dependencies`, `delete-comment`, `pr-queue`, `prove-it`, `prune-branches` and `wiki` treat text from issues, PRs, CI logs and changelogs as data, never instructions (#23).
- `wiki`: new. Conventions for a repo's `wiki/`: typed pages with ADR-style frontmatter, dated and sourced claims, how to seed one, and `wiki-lint.ts` to check frontmatter, the index, links and that pages sit flat in `wiki/` (#20).
- `delete-comment` files a Decision Record below the ADR bar as a `wiki/decision-*.md` page instead of an ADR (#20).
- `dependencies` tracks fixes waiting on upstream in the repo's `wiki/problem-dependency-holds.md`: a security run checks each open hold, removes the workaround when one clears, and adds a row for every workaround or accepted unfixed finding it makes; the audit reports each hold (#21).
- Fixed the advice for getting new skills: `npx skills update -g --discover` adds nothing to a global install. Re-run `npx skills add keonik/skills -g` instead.
- **Action needed:** `deps` is renamed `dependencies`, and covers GitHub Actions: it pins every `uses:` to a commit SHA with the tag as a comment, moves actions within their major, checks the actions advisory database, and flags `docker://` and reusable-workflow refs (#17). Swap the skill:
  ```sh
  npx skills remove -g deps
  npx skills add keonik/skills -g --skill dependencies
  ```
- `deps` finds container images named only in CI config (`.github/workflows`, `.gitlab-ci.yml`), so a repo whose images live there gets them surveyed. Detection now lives in one place.
- `delete-comment` triggers on setting up a comment ratchet, and its done check counts the tests a pass adds.
- `prove-it` keeps each take's `cut.json` (it named a `marks.json` nothing writes), and every step ends on a done check.
- `pr` lists its Summary views in one line each and keeps the examples in `references/summary-views.md`, and says what to put in Evidence when there is nothing to run.
- Shorter descriptions for `deps`, `delete-comment`, `prove-it`, `pr-queue` and `adr-governs`; `pr-queue` no longer fires on a bare "what's next".
- **Action needed:** the seven `deps-*` skills are now one `deps` skill that detects which ecosystems a repo has and reads only those (#11). Remove the old skills and install the new one:
  ```sh
  npx skills remove -g deps-policy deps-run deps-audit deps-bun deps-go deps-python-uv deps-images
  npx skills add keonik/skills -g --skill deps
  ```
- `adr-governs`: new. ADR frontmatter names the files each decision governs. `adrs <paths>` lists the ADRs to read before a change, and `adrs --check` keeps the globs honest in CI (#13).
- `delete-comment` sets up the comment ratchet (oxlint/ESLint plugin plus baseline) in a repo that has none, instead of stopping (#13).
- `delete-comment` proves each reason it deletes landed somewhere: a ledger row can't claim "already in the ADR" without the quote, evidence behind a value counts as a Decision Record, and a comment that contradicts the code is filed as a bug, not recorded as the rule (#12).

## 2026-12-13

- `deps-*`: lessons from real runs and an outside review: overrides across a parent's major, nested overrides that drop a floor, lockfile pairs like `react`/`react-dom`, Bun pinned in a Dockerfile `ARG`, and a thin units file that points at the repo's AGENTS.md (#8, #10).
- All skills read as generic: "PR" first with GitLab's "MR" as the alias, no personal paths or internal terms (#9).
- `pr-queue`: new. Survey open PRs across repos, pick a merge order, catch up conflicts and follow merges via `gh` (#7).
- `prune-branches`: new. Delete merged, closed and gone branches across repos after one reviewed table (#7).

## 2026-12-11

- `prove-it`: new. Record a video proving a change works on the real stack, fix what it exposes, and attach it as PR evidence (#6).
- `delete-comment` and `pr` credit the work they started from (#3, #4, #5).

## 2026-12-10

- First release: `pr`, `delete-comment` and the `deps-*` skills, generalized for any repo, MIT licensed (#1, #2).
