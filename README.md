# skills

Agent skills I use at work and at home, for Claude Code, Codex and any agent that reads `~/.agents/skills`.

Install or update on a machine:

```sh
npx skills add keonik/skills -g
npx skills update -g
```

| Skill | What it does |
|---|---|
| `pr` | PR/MR body template: Why, Summary, Evidence, Merge Danger. Forked from mattpocock/skills with Why added; see its CREDITS.md. |
| `prove-it` | Record a video proving a change works on the real stack, fix what it exposes, attach it as PR/MR evidence. |
| `pr-queue` | Work open PRs across repos: survey, merge order, catch up conflicts, follow merges via `gh`. |
| `prune-branches` | Delete merged, closed and gone branches across repos in one reviewed table. |
| `register-project` | Wire a repo into the home repo, dependency sweep, portfolio and workspace, or carry a rename through them. |
| `delete-comment` | Clear a scope's comments against a repo's comment ratchet. Started from a poteto tweet; see its CREDITS.md. |
| `deps-policy` | Rules for dependency runs: done bar, validation tiers, MR shape. |
| `deps-audit` | Read-only dependency report across ecosystems. |
| `deps-run` | A security or upgrade job from a repo's units file. |
| `deps-bun`, `deps-go`, `deps-python-uv`, `deps-images` | One per ecosystem. |

MIT. Forked skills credit their authors in their own CREDITS.md.
