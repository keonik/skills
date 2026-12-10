---
name: delete-comment
description: Pay down a repo's comment ratchet — sort every comment in a scope into Tautology, Stale, Excuse or Decision Record, delete it, file an issue for each excuse, move each decision into an ADR, then lock the lower count into the baseline. Use when the user says "/delete-comment", "delete comments", "burn down comments", "pay down the comment baseline", or names a file or folder whose comments to clear.
---

# Delete comments

A comment either repeats the code, has gone stale, excuses a hack, or records a decision. None of them belongs
in the code: the first two are deleted, the third becomes an issue, the fourth a test where it can be tested
and an ADR that names the files it governs. The repo's lint rule
bans new comments and holds old ones in a per-file **baseline** that may only go down.

Argument: a path, glob or file list (the **scope**). With none, take the folder with the most budget left in
the baseline that fits in one MR (aim for under ~300 comments).

## 1. Set up

Branch off a fresh `main` in its own worktree (`chore/delete-comments-<scope>`). Find the repo's ratchet,
usually named in its AGENTS.md or CLAUDE.md: the lint rule that bans comments, the per-file baseline it reads,
and the command that regenerates the baseline. Find where ADRs live and copy the shape of an existing one, and
which issue tracker and CLI the repo uses (`gh`, `glab`). If there is no ratchet yet, stop and ask; building
one is its own MR.

## 2. List the comments

Run the comment rule over the scope with the baseline switched off, in machine-readable output, and keep only
its diagnostics. Tool directives (`oxlint-disable … -- reason`, `eslint-disable`, `@ts-expect-error`,
`/// <reference>`, semgrep `ruleid:`/`ok:`, `#__PURE__`) stay; if the rule doesn't already skip them, drop
them from the list. Done when you have file, line and text
for every comment in scope.

## 3. Categorise each one

Read the code around it — the whole function, and grep any symbol, file, flag, spec or ADR it names. Then:

| Category | Test | Action |
| --- | --- | --- |
| **Tautology** | The name, type, signature or next line already says it. Doc comments that restate the function name, section banners (`// --- helpers ---`), step narration (`// loop over rows`), a test's name repeated in its body. | Delete. |
| **Stale** | Names code, behaviour, a ticket, spec step or phase (`042-009:`, `pre-012`, "removed in…", "used to…") that no longer exists or no longer matters to a reader of today's code. Grep before you call it. | Delete. |
| **Excuse** | Explains why the code is wrong, partial or odd instead of fixing it: `TODO`/`FIXME`/`HACK`, "for now", "temporary", "workaround until…", "fallback because X isn't ready", a cast or `any` justified in prose, a duplicated block "kept in sync with…". | Delete; file an issue for the hack. |
| **Decision Record** | Says *why* the code is this way and the reason is non-obvious, still true, and someone would undo it without knowing: an invariant, an ordering constraint, a trade-off, an external quirk, a `ponytail:` ceiling. | Delete; pin it with a test if it can be tested, and move the reason into an ADR that lists the file in `governs:`. |

If a comment is both (an excuse that also records a constraint), the issue wins and quotes the constraint.
When unsure between Tautology and Decision Record, ask: would a competent reader with only the code make the
wrong change? Yes → Decision Record. Most comments are tautologies; don't inflate the ADR count.

Sort comment by comment, never in bulk. Labelling a folder "mostly tautologies" and skimming loses real
reasons; one audit recovered 357 that bulk passes had deleted.

Keep a ledger in a file inside your worktree (never committed): one row per comment block (consecutive comment
lines count as one) with `file:line` on the base commit, its first ~80 characters, the category, and the
destination: ADR and bullet, test name, or issue number, or "—" for Tautology and Stale. Every Decision Record
row needs a destination. Done when every comment in scope has a row.

## 4. Act

- **Delete** every comment in scope. Take blank lines that only framed it, and JSX `{/* */}` braces with it.
  Don't refactor beyond that in this MR. If deleting a comment leaves code that is genuinely unreadable, that
  comment was an Excuse: file it.
- **Issues**: one per hack, not per comment; group comments that excuse the same thing. Title says what to
  fix. Body: where (`file:line` on the base commit), the deleted comment quoted, what's wrong, and the fix
  direction if the comment or code makes it clear. Check open issues first and add to a match instead of
  duplicating. Use the labels the repo gives tooling or tech-debt issues.
- **ADRs**: one per decision *area*, not per comment. A folder's why-comments usually fall into three to
  five areas (platform quirks, a security boundary, a lifecycle), each one ADR whose title states the
  decision and whose body lists the rules as bullets, each naming the module or symbol it governs (not a
  line number). Read the existing ADRs first: amend one that covers the area, and drop a comment an ADR
  already records. Put a rejected alternative under Considered Options only when the comment or code names
  it; never invent one. List the files the ADR explains in its frontmatter as repo-relative globs
  (`governs:`) when the repo uses that convention, and run its check that every glob matches a file.
- **Tests**: a Decision Record that states an edge case or invariant the code can be made to show (a
  boundary value, an ordering, a refusal, a fallback) gets a test that fails if it breaks, named for the
  reason: `test("a 0-byte photo is a permanent no-photo marker, served as 404")`. Find an existing test
  first; write one only where none pins it. Never change production code: a test that fails against today's
  code means the comment was wrong, so correct the ADR instead. Platform behaviour, timing against real
  services and deployment facts stay in the ADR alone. A reason counts as pinned only when a test asserts it;
  a test merely sitting in the same file or folder doesn't count.
- **Never write a new comment** anywhere, CSS and tests included. A reason goes in a name, a test name or an
  ADR.

## 5. Lock it in

1. Run the repo's formatter on the touched files, then lint. The rule reports a stale baseline for each file
   whose count dropped.
2. Regenerate the baseline with the repo's command. It only lowers counts; a diff that
   raises one is wrong.
3. Run type-check and the touched workspaces' tests; deleting a comment must change nothing else.
4. Diff review: every hunk removes comment lines only, plus the baseline, ADRs and new tests, and nothing else.
5. Walk the ledger: open the destination of every Decision Record row and confirm the reason is there.

Done when lint, type-check and tests pass and `git diff --stat` shows only deletions outside the baseline and
ADRs.

## 6. Report

Commit (one line: scope and counts), push, open the MR. The description carries the ledger summary: counts per
category, lines removed, the issues filed (as references that don't close them) and ADRs added. Take the counts from the
ledger, exactly. After opening the MR, post the ledger as an MR note, split across notes if it is long. Tell the
user the same, plus the baseline total before and after.
