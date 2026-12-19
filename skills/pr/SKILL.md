---
name: pr
description: "Use when writing a PR body."
metadata:
  credits:
    skill: show-me
    author: Dex Horthy
    organisation: Humanlayer
    url: "https://github.com/humanlayer/skills/blob/main/plugins/show-me/skills/show-me/SKILL.md"
---

Read `docs/agents/pr.md` (repo, then `~/.claude/docs/agents/`) for `Diagram check:` and `Evidence:`; with none, use the defaults below and suggest `setup-project` once.

Use this template for writing the PR body:

```markdown
## Why

<the problem this solves, who hit it>

## Summary

<diagram, diff-sketch, or tree>

## Evidence

- **Before:** <screenshot/output/failing test run>
  **After:** <screenshot/output/passing test run>

## Merge Danger

**Door:** <one-way or two-way>

<optional: description>

**Blast Radius:** <one-word description>

<optional: potential ramifications of merge>
```

## Sections

Skip all preambles and keep prose brief. Use the user's domain language from `GLOSSARY.md`.

### Why

Two or three sentences on the problem the change solves and who hit it, before anything about the change itself. Link the issue if there is one. A reviewer should know why the PR exists before reading what it changes.

### Summary

Pick the smallest view that makes the key point clear. Most PRs need one.

- Logic or an algorithm: pseudocode.
- Runtime control flow: a call tree.
- UI structure: a component tree, with the state and module boundaries that matter.
- File responsibility or a broad refactor: a shallow file tree.
- Component interaction or data flow: Mermaid.
- What changes, where the surrounding shape already exists: `diff`, shaped like the topic (component tree, file
  layout, call tree, control flow).
- A block that is mostly new, or a target the reader will copy: the whole block.

[`references/summary-views.md`](references/summary-views.md) has an example of each.

When `Diagram check:` is `eel` (or unset and eel is available), check every Mermaid block before you post it, because a syntax error shows the reviewer an error box instead of a diagram. Labels with brackets, quotes or colons are the usual cause: wrap them in double quotes. Write each block to a `.mmd` file and run `eel block.mmd -o /tmp/x.svg`: a broken diagram prints `Error at line N: ...` and exits 1. If `eel` is not on PATH, run it as `bunx @keonik/eel block.mmd -o /tmp/x.svg` (or `npx -y @keonik/eel ...`), which downloads the native binary. Install it with `npm i -g @keonik/eel`, `cargo install eel`, or a [release binary](https://github.com/keonik/eel/releases). When it is `text-tree`, or neither `eel` nor `bunx`/`npx` works, use a text tree instead. eel catches syntax errors, but GitHub renders with Mermaid itself, so it doesn't guarantee GitHub draws the diagram identically.

Place each visual next to the short text it supports. Keep only the calls, files, props, states, and boundaries the reviewer needs.

### Evidence

Concrete evidence that the change works. Show a before and after.

Screenshots are S-tier - when the environment is set up for it and the change is visual.

Execution-based evidence is A-tier. Test results, console output. Show the exact test that now fails and passes, using pseudocode.

Nothing to run (docs, config text)? Say what you checked instead.

### Merge Danger

Describe whether it's a one-way or two-way door. You can walk back through two-way doors, but not one-way doors. A PR that is cheap to roll back is lower risk. Changes that involve destructive actions or hard-to-reverse decisions are one-way doors.

The blast radius is the potential impact or scope of the changes introduced by this PR. Examples are layout shift, breakages for consumers, mobile responsiveness, etc.
