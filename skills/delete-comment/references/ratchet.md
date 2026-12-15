# Setting up a comment ratchet

The ratchet has three parts: a lint rule that bans comments, a per-file baseline the rule reads, and a command that
regenerates the baseline and can only lower it. Set it up as its own PR, before the first pass.

## JavaScript and TypeScript

The rule always runs on oxlint, whatever the repo lints with. In a repo that uses Biome, ESLint, deno lint or no linter,
oxlint runs only this one rule next to the existing linter. oxlint carries the rule everywhere because Biome's plugins
can't read a per-file baseline.

1. Copy [`../scripts/no-comments.js`](../scripts/no-comments.js), [`../scripts/comment-baseline.ts`](../scripts/comment-baseline.ts)
   and [`../scripts/no-comments.test.ts`](../scripts/no-comments.test.ts) into the repo's `scripts/`. The plugin reads
   `../comment-baseline.json` relative to itself, so it has to live one level below the repo root.
2. Turn the rule on in `.oxlintrc.json`: `"jsPlugins": ["./scripts/no-comments.js"]` and
   `"rules": { "local/no-comments": "error" }`.
   - **oxlint already in the repo**: add those two keys to its existing config.
   - **Any other linter**: add `oxlint` as a dev dependency and create `.oxlintrc.json` with those two keys plus
     `"categories": { "correctness": "off" }`, so oxlint reports nothing but comments and never competes with the
     repo's linter. Add `oxlint` to the repo's `lint` script after the existing linter (`biome lint . && oxlint`).
     ESLint can also load the plugin for editor feedback, since it uses the ESLint rule API, but CI and
     `comments:baseline` still go through oxlint.
3. Add `"comments:baseline": "bun scripts/comment-baseline.ts"` to `package.json`.
4. Seed the baseline once with every current comment. Write an empty `{}`, collect the counts into a temp file, then
   move it into place. Never redirect output straight onto `comment-baseline.json`: the plugin reads that file while
   the linter runs.

   ```sh
   echo '{}' > comment-baseline.json
   COMMENT_BASELINE=off npx oxlint -A all -D local/no-comments -f json \
     | jq -S 'reduce (.diagnostics[] | select(.code=="local(no-comments)") | .filename) as $f ({}; .[$f] += 1)' > /tmp/cb.json
   mv /tmp/cb.json comment-baseline.json
   ```

5. Exclude generated files (OpenAPI types, route trees) through `ignorePatterns` in `.oxlintrc.json`, not the baseline. Their
   comments come back on every regeneration.
6. Trim the `directive` regex in `no-comments.js` to the tools the repo actually uses. Every entry is a way to slip a
   comment past the ratchet.
7. Run `oxlint` and the test in CI, and replace the repo's comment guidance in AGENTS.md or CLAUDE.md with: no new comments; a reason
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
