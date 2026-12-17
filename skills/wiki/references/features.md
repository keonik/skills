# The feature list

`wiki/features.md` lists what the product does for the people who use it, and how well each feature is proven. Demos
pick scenes from it, and tests and evals pick what to cover. A repo with a user-facing product has one. A library, a
skills repo or a config repo skips it.

It describes the present, so the history rule doesn't apply: edit rows in place. Date the proof, not the page.

## Rows

One table per area, one row per feature:

```markdown
| ID | What you get | How to reach it | Stage |
|---|---|---|---|
| `share-link` | A link that restores the same view | **Share**, top right | **Shown.** #214 video, 2026-12-02 |
| `ask-history` | What an order looked like at a past date | "What was in order 1042 on 22 February?" | **Built.** Test `history.spec.ts`, never run in CI |
```

- **A feature is something a user can see, do or ask for.** Each row should be enough for one demo scene or one
  test. Leave out internals, and merge near-duplicates.
- **IDs** are short kebab-case, area first, and name the capability rather than the component. Once published they
  don't change. When a feature goes, delete the row and don't reuse its ID.
- **How to reach it** is a prompt in plain words, or the label to click.
- Add columns the repo needs, such as a demo scenario, or whether the eval tool can reach the feature.

## Stages

A feature's stage is the strongest proof it has. The Stage cell opens with it in bold, then names the proof.

| Stage | Proof when an eval can test it | Proof when it can't, such as a screen or a setting |
|---|---|---|
| **Built** | In the product, with a quick check, unit tests or mock data at most | The same |
| **Tested** | Its end-to-end test has passed on a recent build | The same |
| **Shown** | A recording shows it working end to end on the real stack | The same |
| **Measured** | An eval report covers it, with each question repeated | Its end-to-end test runs in CI and passes |
| **Ready** | The problems the eval found are fixed, and a new report meets the repo's pass rate | The problems found in use are fixed, and its test still passes in CI |

- `**Shown, known problem.**` marks a feature that has failed in a recording or an eval, or whose main use an open
  bug affects. It works on every stage but Ready.
- Code that exists is Built. So is a test nobody has run. Don't round up.
- When only part of a feature is proven, say which part.
- A feature that breaks or is substantially rebuilt goes back to the stage its newer proof supports.
- State the repo's pass rate for Ready at the top of the page.

## Using it

- **Recording:** choose features by ID, and put the IDs in the shot list. A good take moves a row to Shown and links
  the video. A failed one adds `known problem` with the issue.
- **Tests and evals:** put the feature ID in the test title or the eval case's name or tags, so a search for the ID
  finds its coverage. Pick what to cover next from the rows with no test, then from those a demo relies on.
- **Building:** a change that adds, removes or reshapes a feature updates its row in the same PR.

## Starting one

Draft rows from the docs, routes, menus and tool registries. Then look for proof: videos on merged PRs, eval reports,
test files and whether CI runs them, and open bugs. Cite what you found in each row. Most rows start at Built.
