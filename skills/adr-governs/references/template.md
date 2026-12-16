# ADR template

Each ADR is `NNNN-<slug>.md`, numbered with the next free number. Branches written in parallel keep the literal `NNNN-` prefix and are numbered when they merge, so they don't race for the same number; `adrs` reads them either way. `adrs --check` enforces the frontmatter:

```markdown
---
status: accepted # accepted | retired | superseded by NNNN
summary: One sentence stating the decision.
governs:
  - server/src/lib/dnc/** # repo-relative globs, each matching at least one file
  - client/src/hooks/use-dnc-*.ts
---

# Title states the decision

## Why

## Rules

Bullets, each naming the module or symbol it governs. Name symbols, not line numbers.

## Consequences

## Considered options

Only alternatives that were really weighed.
```

- **`governs`:** the files where breaking one of the ADR's rules would be a mistake. A glob that matches nothing fails
  the check, so a move or rename forces the ADR to follow.
- **`summary`:** what `adrs <paths>` prints, so a reader can decide from it alone whether to open the ADR.
- **Status:** retired and superseded ADRs drop out of lookups and need no `governs`.
- **Replacing an ADR:** follow the repo's own rule if it has one. Otherwise delete the old ADR in the PR that adds the
  new one, so every ADR in the folder is current. The new ADR names the old number and gives its reason under
  Considered options ("we did X, and dropped it because Y"). Repoint every mention of the old number, and never reuse it.
