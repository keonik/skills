# keonik/skills

Public agent skills, installed with `npx skills add keonik/skills -g`.

- release-please writes `CHANGELOG.md` and the version from squashed PR titles; leave both alone. Merging its open release PR publishes the release.
- Title every PR as a conventional commit scoped to the skill, written for the people who installed it: `fix(dependencies): stop filenames running as commands`. `feat` adds behaviour (minor), `fix` corrects it (patch). A change to a skill's instructions is `feat` or `fix`, never `docs`; `docs`, `ci` and `chore` stay out of the changelog.
- When users must run something after updating, such as after a skill is renamed or removed, use `!` (major) and put the command in the PR body:
  ```
  BEGIN_COMMIT_OVERRIDE
  feat(dependencies)!: rename deps to dependencies

  BREAKING CHANGE: run `npx skills remove -g deps`, then `npx skills add keonik/skills -g --skill dependencies`
  END_COMMIT_OVERRIDE
  ```
- Public repo: keep personal and host-specific details out.
- A skill names no one repo's layout, forge or product. A path a repo might keep elsewhere is a `docs/agents/<topic>.md` key with a default, listed in `skills/setup-project/references/topics.md`; a forge command is given for both `gh` and `glab`; an example uses a made-up product.
- A change to a skill's instructions starts from a case where an agent got it wrong. Add that case to `evals/<skill>/evals.json` at the top of this repo, outside `skills/` so it is not installed with the skill (the `skill-creator` format: a prompt as a user would type it, fixture files, and expectations a file listing or a read can settle). Run it in a fresh subagent against the skill before and after your change, and put both results in the PR. A case that passes before the change proves nothing: rewrite it until it fails. `evals/adr-governs/` is the example.
- No new comments: a reason goes in a name, a test name, an ADR or a `wiki/decision-*.md` page. `scripts/comments.sh check` (run in CI) fails on a new comment; when it reports a stale baseline, run `scripts/comments.sh baseline`. A renamed file carries its `comment-baseline.json` entry by hand.
- `wiki/` holds decisions below the ADR bar; `wiki/index.md` lists them. `bun skills/wiki/scripts/wiki-lint.ts` checks it.
