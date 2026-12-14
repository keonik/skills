# Seeding a repo wiki

Work in a fresh worktree off the default branch, on its own branch and PR.

1. **Survey what the repo already knows** before writing a page: `AGENTS.md`/`CLAUDE.md`, `CONTEXT.md` or a
   glossary, `docs/`, ADRs, the repo's own agent skills, and the reasoning outside docs: long PR bodies, closed
   issues, commit bodies, unmerged research branches. Done when you can say, for each, what questions it answers.
2. **Write `knowledge-map.md`** from that survey: a table of question → where the answer lives, and a list of the
   ADRs with their summaries. Where the repo's skills or docs already work like a wiki, the map is most of the seed.
3. **Write pages only for what nothing covers**: a decision with its reasoning scattered across PRs, a problem that
   recurs in issues, a playbook learned from real runs. One page per thing, in the format in `SKILL.md`.
4. **Record drift, don't fix it.** Contradictions between the docs, the code and the history go in
   `problem-doc-drift.md`. Fixing them is a separate change.
5. **Write `index.md`**, add one line to the repo's `AGENTS.md`/`CLAUDE.md` pointing at it, and run the lint.

Before pushing:

- Apply the repo's naming and publicity rules to the wiki (a public repo says "the hosted instance", not its
  hostname).
- Run the repo's formatter on `wiki/`; CI may format-check markdown, and a fresh worktree needs its dependencies
  installed first.
- In a repo that packages skills, keep `SKILL.md` out of `wiki/` so the installer doesn't offer it as one.
- Write the PR body with the repo's own PR rules; where they conflict with your PR template, keep the body short
  and say which you followed.

A closed issue with no linked PR can only be cited by its number.
