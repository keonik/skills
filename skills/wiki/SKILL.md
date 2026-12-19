---
name: wiki
description: Conventions for a repo's `wiki/`, the agent memory of decisions, recurring problems, playbooks and the feature list that lives beside the code. Use when writing, editing, seeding or linting a repo's `wiki/`, filing a decision, problem or playbook page, or listing a product's features and how proven each one is.
---

# Repo wiki

A repo's `wiki/` holds what an agent needs and can't read off the code: decisions below the ADR bar or not about
code, recurring problems, how subsystems hang together, and playbooks. Each page is a **history**: dated claims
with sources, superseded rather than rewritten.

Read `docs/agents/wiki.md` (repo, then `~/.claude/docs/agents/`) for `Wiki:`, `Wiki dir:`, `Visibility:`, `Features page:` and `Lint:`; with none, infer them from `wiki/` and the remote and suggest `setup-project` once.

## Pages

Pages sit flat in `wiki/`. `index.md` lists every page as a link followed by its `summary`, grouped by type, and
may open with a "Start here" group. The repo's own wiki rules go in an `## Conventions` section of `index.md`; there
is no `conventions.md` page. `knowledge-map.md` says which existing doc, ADR, skill, PR or issue answers which
question; it points, never restates, and a repo with no docs, ADRs or skills to point at skips it. `features.md` is
required in a repo with a user-facing product: every feature with a stable ID and a stage from Built to Ready, which
demos, tests and evals work from; its format is in [`references/features.md`](references/features.md). Every other page
is one thing, named `<type>-<slug>.md` (`decision-paywall.md`), and opens with:

```yaml
---
type: decision # decision | problem | subsystem | playbook | preference
summary: "Hosting: Cloudflare Workers, for the free egress."
status: active # active | superseded by <page, ADR NNNN, skill or URL> | retired
date: YYYY-MM-DD # when the page was first written; claims inside carry their own dates
---
```

Quote `summary`, as above, when it contains `: ` or starts with a backtick, `@` or another YAML-special character.

| Type | Holds |
| --- | --- |
| `decision` | A choice and its reason, below the ADR bar or not about code: hosting, process, tooling, cross-repo. |
| `problem` | Something that recurs: each occurrence dated, with its fix or workaround. A standing list of hazards or setup steps is a `playbook`; how a part works is a `subsystem`. |
| `subsystem` | How a part of the system fits together, where no doc already says it. |
| `playbook` | Steps that worked for a recurring task, and the lessons from running them. |
| `preference` | How a person likes things done. Only in a personal or home wiki. |

`summary` and `status` mean what they mean in ADR frontmatter (the `adr-governs` skill), so one reading covers both.

## Decision: ADR or wiki page

A decision that is hard to reverse, surprising without context and the result of a real trade-off (the
`domain-modeling` skill's ADR bar) is about code and goes in an ADR, found through `adrs <paths>` (the
`adr-governs` skill). Everything else is a `decision-*` page. The wiki never restates an ADR; `knowledge-map.md`
links to it. When a `decision-*` page grows into an ADR, write the ADR and set the page's status to
`superseded by ADR NNNN`, keeping the history the ADR leaves out. A page with nothing beyond an ADR (one the ADR
fully covers, or one that only records why an ADR was retired or superseded, which the ADR in `docs/adr/superseded/` keeps) is deleted, and `knowledge-map.md` links the ADR. A page that points at an ADR that has since moved to `docs/adr/superseded/` keeps its link to the number.

## Writing a page

- **Date every claim.** Claims about code cite `owner/repo@sha`.
- **History, not present**, except in `features.md`. Write "as of 2026-12-14 at `owner/repo@abc1234`", never a bare "currently".
- **Supersede.** When something changes, add a new dated claim and mark the old one superseded, leaving its text as
  written. A whole page replaced gets `status: superseded by <page>`.
- **Cite sources** (issues, PRs, commits, transcripts, docs) by link or number, and leave their text where it is. A
  closed issue with no linked PR can only be cited by its number.
- **Doc drift** goes in `problem-doc-drift.md`: a table of doc, what it says, what the code or history says. Fix
  the doc in its own change and strike the row with a dated note.
- **No secrets**, keys, tokens or `.env` values in any wiki. **Public repos** also leave out personal names,
  hostnames and private repo names. Follow the repo's own naming rules in the wiki too.
- **Work tracking** (rollouts, to-do lists) goes in the repo's issue tracker; the wiki records what happened and why.
- **Link related pages**, and add the page to `index.md` in the same change.

A repo with no `wiki/` gets one when its first page is filed: create `index.md` with a one-line purpose that links
this skill as `https://github.com/keonik/skills/blob/main/skills/wiki/SKILL.md`, and a heading per type in use.

## Seeding

To start a wiki for a repo that has none, follow [`references/seeding.md`](references/seeding.md).

## Linting

Run [`scripts/wiki-lint.ts`](scripts/wiki-lint.ts) from the repo root (Bun 1.2.21 or later; pass the folder if it
isn't `wiki`):

```sh
bun <this skill>/scripts/wiki-lint.ts [wiki]
```

It checks the frontmatter and filename prefix, that each row in `features.md` has its own ID and a known stage, that no page sits in a subfolder, that `index.md` lists every page
(so none is an orphan), that every relative `.md` link resolves (it ignores links containing `:`, such as URLs), and
that a `superseded by` page or `NNNN-*.md` in `docs/adr/` or `docs/adr/superseded/` exists (change `ADR_DIRS` for ADRs kept elsewhere); any other
target, such as a skill or a URL, is taken as written. Done when it prints `wiki ok`. Then read for what it can't
judge: a bare "currently", an undated claim, a code claim without a sha, an ADR restated instead of linked.
