# Setting up a comment ratchet

The ratchet has three parts: a lint rule that bans comments, a per-file baseline the rule reads, and a command that
regenerates the baseline and can only lower it. Set it up as its own PR, before the first pass.

## JavaScript and TypeScript (oxlint or ESLint)

1. Copy [`../scripts/no-comments.js`](../scripts/no-comments.js), [`../scripts/comment-baseline.ts`](../scripts/comment-baseline.ts)
   and [`../scripts/no-comments.test.ts`](../scripts/no-comments.test.ts) into the repo's `scripts/`. The plugin reads
   `../comment-baseline.json` relative to itself, so it has to live one level below the repo root.
2. Register the plugin and turn the rule on:
   - **oxlint** (`.oxlintrc.json`): `"jsPlugins": ["./scripts/no-comments.js"]` and
     `"rules": { "local/no-comments": "error" }`.
   - **ESLint** (flat config): the plugin uses the ESLint rule API. Import it, register it as `plugins: { local }`, and
     set `"local/no-comments": "error"`. Then change the `oxlint` call in `comment-baseline.ts` to
     `eslint --rule '{"local/no-comments":"error"}' -f json` and read ESLint's JSON shape (one entry per file, with
     `messages`).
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

5. Exclude generated files (OpenAPI types, route trees) through the linter's ignore patterns, not the baseline. Their
   comments come back on every regeneration.
6. Trim the `directive` regex in `no-comments.js` to the tools the repo actually uses. Every entry is a way to slip a
   comment past the ratchet.
7. Run the test in CI, and replace the repo's comment guidance in AGENTS.md or CLAUDE.md with: no new comments; a reason
   goes in a name, a test name or an ADR; when lint reports a stale baseline, run `comments:baseline`; a renamed file
   carries its entry by hand.

Done when adding a comment to a baselined file fails lint, deleting one reports a stale baseline, `comments:baseline`
clears that, and CI runs all three.

## Other languages

Build the same three parts with the language's own tooling: a counter that fails a file above its baseline and reports
it stale below, a JSON baseline keyed by repo-relative path, and a regenerator that takes `min(old, now)` and never adds
a file. Keep tool directives (`//nolint`, `#[allow]`, `// swiftlint:disable`) out of the count.
