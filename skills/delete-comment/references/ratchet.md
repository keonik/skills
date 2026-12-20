# Setting up a comment ratchet

The ratchet has three parts: a lint rule that bans comments, a per-file baseline the rule reads, and a command that
regenerates the baseline and can only lower it. Set it up as its own PR, before the first pass.

## JavaScript and TypeScript

The rule runs in `bun lint`, Bun's built-in linter, whatever else the repo lints with. Nothing is installed: `bun lint`
loads the plugin from `bunfig.toml`, `.oxlintrc.json` or an ESLint config, and Biome's plugins can't read a per-file
baseline. Check `bun --version` is 1.5.0 or later first.

1. Copy [`../scripts/no-comments.js`](../scripts/no-comments.js), [`../scripts/comment-baseline.ts`](../scripts/comment-baseline.ts)
   and [`../scripts/no-comments.test.ts`](../scripts/no-comments.test.ts) into the repo's `scripts/`. The plugin reads
   `../comment-baseline.json` relative to itself, so it has to live one level below the repo root.
2. Turn the rule on where `bun lint` reads its config:
   - **No linter**: in `bunfig.toml`, `[lint]` with `plugins = ["./scripts/no-comments.js"]` and `[lint.rules]` with
     `"local/no-comments" = "error"`. Bun's default rules stay on beside it. Add `"lint": "bun lint"` to `package.json`.
   - **oxlint config**: add `"jsPlugins": ["./scripts/no-comments.js"]` and `"rules": { "local/no-comments": "error" }`
     to `.oxlintrc.json`. Set the `lint` script to `bun lint`.
   - **ESLint config**: in `eslint.config.js`, `import local from "./scripts/no-comments.js"`, then add
     `plugins: { local }` and `rules: { "local/no-comments": "error" }` to a config object. Set the `lint` script to `bun lint`.
   - **Biome or any other linter**: create `.oxlintrc.json` with the `jsPlugins` and `rules` keys above plus
     `"categories": { "correctness": "off" }`, so `bun lint` reports nothing but comments and never competes with the
     repo's linter. Add `bun lint` to the repo's `lint` script after the existing linter (`biome lint . && bun lint`).
3. Add `"comments:baseline": "bun scripts/comment-baseline.ts"` to `package.json`.
4. Seed the baseline once with every current comment: write an empty `{}` to `comment-baseline.json` (the plugin needs
   the file to load), then run `bun scripts/comment-baseline.ts --seed`.
5. Exclude generated files (OpenAPI types, route trees) with `[lint] ignorePatterns` in `bunfig.toml`, or `ignorePatterns`
   in `.oxlintrc.json`, not the baseline. Their comments come back on every regeneration.
6. Trim the `directive` regex in `no-comments.js` to the tools the repo actually uses. Every entry is a way to slip a
   comment past the ratchet.
7. Run `bun lint` and the test in CI, and replace the repo's comment guidance in AGENTS.md or CLAUDE.md with: no new comments; a reason
   goes in a name, a test name, an ADR or a `wiki/decision-*.md` page; when lint reports a stale baseline, run `comments:baseline`; a renamed file
   carries its entry by hand.

Done when adding a comment to a baselined file fails lint, deleting one reports a stale baseline, `comments:baseline`
clears that, and CI runs all three.

## Any language, no linter needed

[`../scripts/comments.sh`](../scripts/comments.sh) is the whole ratchet in bash, on top of
[ast-grep](https://ast-grep.github.io) and `jq`. It reads Go, Python, Rust, Swift, bash, JavaScript and TypeScript
through real parsers, so `//` inside a string isn't counted. Use it for every repo that isn't JavaScript or
TypeScript, and for mixed repos. Pick one ratchet per repo; never run both over the same files.

1. Copy `comments.sh` and [`../scripts/comments.test.sh`](../scripts/comments.test.sh) into the repo's `scripts/`.
   Install ast-grep (`brew install ast-grep`, `cargo install ast-grep` or `pip install ast-grep-cli`).
2. Seed the baseline once: `scripts/comments.sh seed`.
3. Exclude generated files with a `.gitignore` entry, or `--globs '!path'` in `matches()`, not the baseline.
4. Trim the `directive` regex to the tools the repo actually uses. To add a language, add one `rule` line naming its
   comment node kinds (`ast-grep run -l <lang> --debug-query=cst -p '<code>'` shows them).
5. Run `scripts/comments.sh check` and `scripts/comments.test.sh` in CI, and update AGENTS.md or CLAUDE.md as in step 7
   above, with `scripts/comments.sh baseline` as the regenerate command.
6. Optional, for anyone who wants the check before CI, as a pre-commit hook:

   ```sh
   printf '#!/bin/sh\nexec scripts/comments.sh check\n' > "$(git rev-parse --git-path hooks)/pre-commit"
   chmod +x "$(git rev-parse --git-path hooks)/pre-commit"
   ```

   This replaces an existing `pre-commit` hook, so check for one first and add the line to it instead. Repos that
   manage hooks with Husky, lefthook or pre-commit add `scripts/comments.sh check` there.

`scripts/comments.sh list` prints `file:line: text` for every comment, baseline ignored: the list for a pass.

Done when the same three behaviours as above hold with `check` and `baseline`, and CI runs `check` and the test.
