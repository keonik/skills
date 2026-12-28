# skills

Agent skills I use day to day, for Claude Code, Codex and any agent that reads `~/.agents/skills`.

Install or update on a machine:

```sh
npx skills add keonik/skills -g
npx skills update -g
```

`update` only refreshes skills you already have. Re-run `npx skills add keonik/skills -g` to pick up skills added since your install. See [CHANGELOG.md](CHANGELOG.md) for what changed and anything you need to run after updating.

| Skill | What it does |
|---|---|
| `pr` | PR/MR body template: Why, Summary, Evidence, Merge Danger. Forked from mattpocock/skills with Why added; see its CREDITS.md. |
| `prove-it` | Record a video proving a change works on the real stack, fix what it exposes, attach it as PR/MR evidence. |
| `product-demo` | Build a customer-facing walkthrough from the opening interaction through the visible outcome, using Prove It for verification and capture. |
| `explainer-clip` | A short motion-graphics film built for one product around one object and one story, with no synthetic voice and every number tied to a committed line, including where the product loses. Renders with Bloodshot; see its CREDITS.md. |
| `delete-comment` | Clear a scope's comments against a repo's comment ratchet, and set the ratchet up (a `bun lint` rule next to any JS linter, or a bash script for any language) where there is none. Started from a poteto tweet; see its CREDITS.md. |
| `adr-governs` | ADR frontmatter naming the files each decision governs; `adrs <paths>` lists the ADRs to read before a change, and `adrs --check` keeps the globs honest in CI. |
| `dependencies` | Dependency audits and security or upgrade runs across bun, Go, uv, Rust (Cargo), Gradle (Android/JVM), container images and GitHub Actions; reads only the ecosystems a repo has. |
| `setup-project` | Set a project up in one pass: the remote, the choices the other skills would ask each run (diagram checker, recorder, forge, dependency mode, wiki, ratchet, benchmark reports) recorded in `docs/agents/`, optional local git guards, then a hand-off to your own registry skill. Choices process from mattpocock/skills; see its CREDITS.md. |
| `wiki` | Conventions for a repo's `wiki/` of decisions, problems, playbooks and the product's feature list with how proven each feature is: typed frontmatter, dated sourced claims, seeding, and a lint script. |
| `benchmark` | Compare versions, settings or runtimes fairly: current releases, matched settings, checked outputs, repeated runs, and a report in the repo. |

## How to use them

**Run `setup-project` once per repo** (`/setup-project` in Claude Code). It's the one skill you call by name. It asks the questions the others would ask every run and writes the answers to `docs/agents/`, so every later run starts from the repo's own choices. On a new machine, run `skills/setup-project/scripts/install-defaults` (from wherever the skill is installed) to copy the default `delete-comment`, `adr-governs`, `wiki` and `domain` settings into `~/.claude/docs/agents/`; it never overwrites a file you have.

**Then ask in plain words.** The rest load when your request matches their description: "audit the dependencies", "prove this works", "write the PR body". Name the skill only if it didn't load.

Where each one fits in a change:

- **Before you plan** — `adr-governs` lists the decisions that cover the files you're about to touch. Read them before the agent proposes something an ADR already ruled out.
- **While you decide** — `benchmark` when the answer is a number, `wiki` when the decision or the fix is worth keeping but too small for an ADR.
- **Before you call it done** — `prove-it`. Tests passing isn't the bar; watching it work the way a user would is. Most of its value is the bugs the recording finds.
- **When you open the PR** — `pr`, with the video from `prove-it` as Evidence.
- **On a schedule** — `dependencies` for a security or upgrade run that ends in one PR, `delete-comment` to pay down comments a few files at a time.
- **For a customer** — `product-demo`, one user's journey start to finish.
- **To announce it** — `explainer-clip`, what it does, what it replaces and how it measures up, as a short film.

A few habits make any of them work better:

- **Give the reason, not just the task.** "Upgrade X because CVE-Y" lets the agent stop at the right version. "Upgrade X" doesn't.
- **One change per PR.** Agents bundle readily. Reviewers can't.
- **Keep decisions in the repo.** ADRs and `wiki/` pages are what the next session reads instead of rediscovering. Chat history is gone after the chat ends.
- **Watch the result, not the log.** Look at the screen, the frames, the actual output. An agent's summary of its own work is a claim.
- **When the agent gets something wrong, fix it in the repo**: a test, a lint rule, a line in the skill. Repeating the correction in chat fixes nothing next time.

They pair with [mattpocock/skills](https://github.com/mattpocock/skills) (`grilling`, `to-spec`, `tdd`, `code-review`), and `setup-project` shares its `docs/agents/` folder. Some agents ship with skills turned off; check your tool's settings if none of them load.

MIT. Forked skills credit their authors in their own CREDITS.md.
