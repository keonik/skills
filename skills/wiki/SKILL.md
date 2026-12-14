---
name: wiki
description: Conventions for a repo's `wiki/`, the agent memory of decisions, recurring problems and playbooks that lives beside the code. Use when writing, editing, seeding or linting a repo's `wiki/`, or filing a decision, problem or playbook page.
---

# Repo wiki

A repo's `wiki/` holds what an agent needs and can't read off the code: decisions below the ADR bar or not about
code, recurring problems, how subsystems hang together, and playbooks. Each page is a **history**: dated claims
with sources, superseded rather than rewritten.

## Pages

`index.md` lists every page with a link and its one-line summary, grouped by type. `knowledge-map.md` says which
existing doc, ADR, skill, PR or issue answers which question; it points, never restates. Every other page is one
thing, named `<type>-<slug>.md` (`decision-paywall.md`), and opens with:

```yaml
---
type: decision # decision | problem | subsystem | playbook | preference
summary: One sentence, enough to tell if it matters for your change.
status: active # active | superseded by <page or ADR NNNN> | retired
date: YYYY-MM-DD # when the page was written
---
```

| Type | Holds |
| --- | --- |
| `decision` | A choice and its reason, below the ADR bar or not about code: hosting, process, tooling, cross-repo. |
| `problem` | Something that keeps going wrong: each occurrence dated, with its fix or workaround. |
| `subsystem` | How a part of the system fits together, where no doc already says it. |
| `playbook` | Steps that worked for a recurring task, and the lessons from running them. |
| `preference` | How a person likes things done. Only in a personal or home wiki. |

`summary` and `status` mean what they mean in ADR frontmatter (the `adr-governs` skill), so one reading covers both.

## Decision: ADR or wiki page

A decision that is hard to reverse, surprising without context and the result of a real trade-off (the
`domain-modeling` skill's ADR bar) is about code and goes in an ADR, found through `adrs <paths>` (the
`adr-governs` skill). Everything else is a `decision-*` page. The wiki never restates an ADR; `knowledge-map.md`
links to it. When a `decision-*` page grows into an ADR, write the ADR and set the page's status to
`superseded by ADR NNNN`.

## Writing a page

- **Date every claim.** Claims about code cite `owner/repo@sha`.
- **History, not present.** Write "as of 2026-12-14 at `owner/repo@abc1234`", never a bare "currently".
- **Supersede.** When something changes, add a new dated claim and mark the old one superseded, leaving its text as
  written. A whole page replaced gets `status: superseded by <page>`.
- **Cite sources** (issues, PRs, commits, transcripts, docs) by link or number, and leave their text where it is. A
  closed issue with no linked PR can only be cited by its number.
- **Doc drift** goes in `problem-doc-drift.md`: a table of doc, what it says, what the code or history says. Fix
  the doc in its own change and strike the row with a dated note.
- **Public repos** hold only what is fit for the public: no personal names, hostnames, private repo names or
  secrets. Follow the repo's own naming rules in the wiki too.
- **Link related pages**, and add the page to `index.md` in the same change.

A repo with no `wiki/` gets one when its first page is filed: create `index.md` with a one-line purpose and a
heading per type in use.

## Seeding

To start a wiki for a repo that has none, follow [`references/seeding.md`](references/seeding.md).

## Linting

Run [`scripts/wiki-lint.ts`](scripts/wiki-lint.ts) from the repo root (Bun 1.2.21 or later; pass the folder if it
isn't `wiki`):

```sh
bun <this skill>/scripts/wiki-lint.ts [wiki]
```

It checks the frontmatter and filename prefix, that `index.md` lists every page (so none is an orphan), that every
relative `.md` link resolves, and that each `superseded by` names a page or a `docs/adr/NNNN-*.md` that exists
(change `ADR_DIR` for ADRs kept elsewhere). Done when it prints `wiki ok`. Then read for what it can't judge: a bare
"currently", an undated claim, a code claim without a sha, an ADR restated instead of linked.
