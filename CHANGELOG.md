# Changelog

User-facing changes to these skills, newest first. Entries under **BREAKING CHANGES**, or marked **Action needed** in older ones, ask you to run something after `npx skills update -g`.

`npx skills update -g` does not install skills added since your last install, and it keeps skills that were deleted here. Re-run `npx skills add keonik/skills -g` to pick up new skills.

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
