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
| `delete-comment` | Clear a scope's comments against a repo's comment ratchet, and set the ratchet up (an oxlint rule next to any JS linter, or a bash script for any language) where there is none. Started from a poteto tweet; see its CREDITS.md. |
| `adr-governs` | ADR frontmatter naming the files each decision governs; `adrs <paths>` lists the ADRs to read before a change, and `adrs --check` keeps the globs honest in CI. |
| `dependencies` | Dependency audits and security or upgrade runs across bun, Go, uv, Rust (Cargo), Gradle (Android/JVM), container images and GitHub Actions; reads only the ecosystems a repo has. |
| `setup` | Ask once the choices the other skills would ask each run (diagram checker, recorder, forge, dependency mode, wiki, ratchet, benchmark reports) and record them in `docs/agents/`. Process from mattpocock/skills; see its CREDITS.md. |
| `wiki` | Conventions for a repo's `wiki/` of decisions, problems, playbooks and the product's feature list with how proven each feature is: typed frontmatter, dated sourced claims, seeding, and a lint script. |
| `benchmark` | Compare versions, settings or runtimes fairly: current releases, matched settings, checked outputs, repeated runs, and a report in the repo. |
| `seo-handoff` | Research one site and write a client-ready SEO brief: one page to build or retarget, the links and fixes behind it, and sourced evidence. Local audit script, DataForSEO market data and Search Console read from environment credentials, with the spend estimated and totalled. |

MIT. Forked skills credit their authors in their own CREDITS.md.
