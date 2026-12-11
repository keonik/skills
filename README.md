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
| `delete-comment` | Clear a scope's comments against a repo's comment ratchet. Started from a poteto tweet; see its CREDITS.md. |
| `deps-policy` | Rules for dependency runs: done bar, validation tiers, MR shape. |
| `deps-audit` | Read-only dependency report across ecosystems. |
| `deps-run` | A security or upgrade job from a repo's units file. |
| `deps-bun`, `deps-go`, `deps-python-uv`, `deps-images` | One per ecosystem. |

MIT. Forked skills credit their authors in their own CREDITS.md.
