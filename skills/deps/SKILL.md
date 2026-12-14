---
name: deps
description: Dependency work in bun, Go, uv and container-image repos — CVE and advisory fixes, outdated packages, base-image bumps, upgrade sweeps, read-only dependency audits, and scheduled security or upgrade runs that end in one PR. Use for any request to update, upgrade, audit, or clear advisories in dependencies or base images.
---

# Dependencies

One skill for every ecosystem. Read only what this repo needs. Paths below are relative to this skill's folder.

## 1. Detect the components

From the repo root, one listing finds them all, at any depth (a workspace, a second Dockerfile):

```sh
git ls-files | grep -E '(^|/)(go\.mod|bun\.lock|uv\.lock|[^/]*Dockerfile[^/]*|compose[^/]*\.ya?ml|docker-compose[^/]*\.ya?ml)$'
```

| Marker | Read |
|---|---|
| `go.mod` | `references/go.md` |
| `bun.lock` | `references/bun.md` |
| `uv.lock` | `references/python-uv.md` |
| `*Dockerfile*`, `*compose*.y*ml` | `references/images.md` |

Each marker's folder is one **unit**. Read each matched reference once, however many units share it. Check:
every listed path is a unit or an exception from the units file.

## 2. Pick the mode

- **audit**: a read-only report (health check, security posture, dry run, planning a sweep). Read
  `references/audit.md`.
- **security run**: every advisory with a published fix into one PR. Read `references/run.md`.
- **upgrade run**: every outdated minor and patch into one PR; majors become planning issues. Read
  `references/run.md`.

A one-off request ("bump X", "fix this CVE") is a run scoped to what it names.

## 3. Read the policy

Always read `references/policy.md`: what counts as done, validation tiers, what goes in the PR.

## 4. Read the units file

`.workflow/automations/deps/units.md`, when the repo has one. It holds only what detection can't know:

```markdown
# Deps units

Mode: safe-path            <!-- or full; a person's request can override it -->
Validation: see .agents/run.md   <!-- or the commands themselves, per unit -->

## Risk tiers
- Tier 2: react, react-dom, leaflet
- Tier 3: @anthropic-ai/sdk

## Exceptions
- skip `examples/`: fixtures, never built
- `docker/dev.Dockerfile`: local only, never ships; survey, no PR
- base branch: develop
```

- **Mode**: `safe-path` or `full` (defined in `references/run.md`). No file means `full`.
- **Validation**: the commands that prove a change, or a pointer to the repo's run doc. Repos keep their Run
  and validate steps in `.agents/run.md`, named by one line in AGENTS.md or CLAUDE.md; follow the pointer and
  read the steps there. No file and no run doc: find the checks the repo has (scripts, CI config) and name
  them in the report or PR.
- **Risk tiers**: packages whose tier the policy's table wouldn't guess. Anything unlisted takes the
  table's tier.
- **Exceptions**: paths to skip or treat specially, each with its reason, and a base branch other than
  origin's default.
