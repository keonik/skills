---
name: adr-governs
description: Find the ADRs that govern the files you are about to change, or set up that lookup (`governs:` frontmatter and an `adrs` script) in a repo. Use before planning or editing code in a repo with docs/adr, when writing or amending an ADR, or when asked which decisions cover a file.
---

# ADRs that govern files

An ADR is only read if the agent changing the code knows it exists. Each ADR names the files it **governs** in its
frontmatter. One command prints the ADRs that govern any set of paths, at roughly 30 tokens per ADR, and a check
keeps those globs honest.

Read `docs/agents/adr-governs.md` (repo, then `~/.claude/docs/agents/`) for `ADR dir:`, `Superseded dir:` and `Lookup:`; with none, detect them and suggest `setup-project` once.

## Look up

In a repo that has it (an `adrs` script, or `scripts/adrs.ts`):

- **Before planning or editing:** `bun run adrs <path…>`. Paths may be files or folders. Read every ADR it lists before
  you decide how to change the code.
- **Before opening a PR:** `bun run adrs --changed` lists the ADRs governing everything changed against `origin/main`.
  If a change alters a rule one of them records, update that ADR in the same PR.
- **When writing or amending an ADR:** give it the frontmatter in [`references/template.md`](references/template.md),
  then run `bun run adrs --check`. An ADR that is superseded or retired moves to `docs/adr/superseded/`; the lookup and
  `--check` read only the live ADRs in `docs/adr/`.

Done when every ADR the lookup listed has been read, or the command printed `No ADR governs …`.

## Set up

When the repo has ADRs but no lookup, set it up as its own PR:

1. Copy [`scripts/adrs.ts`](scripts/adrs.ts) and [`scripts/adrs.test.ts`](scripts/adrs.test.ts) into the repo's
   `scripts/`. They need Bun 1.2.21 or later (`Bun.YAML`, `Bun.Glob`) and no dependencies. If the ADRs live somewhere
   other than `docs/adr`, change `ADR_DIR` (`SUPERSEDED_DIR` follows it).
2. Add `"adrs": "bun scripts/adrs.ts"` to `package.json`. Run `adrs --check` wherever lint already runs (the check
   script, CI), and run the test wherever CI runs tests.
3. Put the template from [`references/template.md`](references/template.md) in the ADR folder's `README.md`.
4. Give every existing ADR the frontmatter:
   - **`governs`:** take the paths and symbols the ADR names and grep each symbol to its file. List the files where
     breaking one of its rules would be a mistake, not every file it mentions in passing. Prefer a folder glob
     (`server/src/lib/dnc/**`) to a list when the whole folder is the ADR's subject.
   - **`summary`:** one sentence stating the decision, written so a reader can tell from the summary alone whether
     the ADR matters for their change.
   - **`status`:** an ADR whose subject was removed is `retired`. One replaced by another is `superseded by NNNN`.
     Neither needs `governs`; move each to `docs/adr/superseded/`, keeping its number and file name.
5. Add one line to the repo's agent instructions (AGENTS.md or CLAUDE.md): before planning or editing, run
   `bun run adrs <paths>` and read what it lists; when you change a rule an ADR records, update that ADR in the same
   PR.

Done when `adrs --check` passes in CI, `adrs <a governed file>` lists its ADRs, and `adrs --changed` runs.

A repo with no `package.json` still runs the script with `bun scripts/adrs.ts`. Wire `--check` into whatever CI it
has.
