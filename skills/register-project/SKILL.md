---
name: register-project
description: Wire a repo into everything that tracks your projects (home repo pointer, git remote, dependency sweep, portfolio, IDE workspace) in one pass, or carry a rename or retirement through all of them. Use when a new project starts, when asked to "add this to my home repo", deps checks or portfolio, or when a repo is renamed, moved or archived.
---

# Register a project

A project lives in many lists. Missing one shows up weeks later: no dependency PRs, no portfolio card, an agent that
can't find the repo. This skill walks the **registry**, the full set of places a project must appear, so none is missed.

## The registry

The registry is defined by the home repo (the repo the agent runs from, holding the shared `AGENTS.md`). Look for a
section named "Registering a project" there. It lists each touchpoint and the file, command or host behind it.

If there is no such section, assume this default registry, look up each touchpoint's location in the environment,
confirm the list with the user, and then write it into the home `AGENTS.md`:

| Touchpoint | Typical location |
|---|---|
| Git remote | GitHub repo, visibility and owner agreed with the user |
| Home pointer | the "Other Repos" list in the home `AGENTS.md`: one line naming what the repo is, its path on each machine, its clone URL, and what to read first |
| Dependency sweep | the bot or script's repo list |
| Portfolio | the personal site's projects content folder |
| Workspace | the IDE or agent workspace list (e.g. `orca repo add <path>`) |
| Deploy | DNS or hosting entry, when the project is served |

## Steps

1. **Pick the mode.** One of: *register* (a new project), *rename* (the name, owner or path changed), *retire*
   (archived or deleted). Read the repo's README, `AGENTS.md` and recent commits so pointer and portfolio text
   describe what it actually is. Done when the mode and a one-line description are settled.

2. **Audit every touchpoint.** For each one, check its current state and mark it *done*, *missing* or *stale*. Read
   remote files on other hosts over ssh rather than asking the user to paste them. Present one table, with the proposed
   change on each row, and get a single approval. Ask about public vs private here, never assume it.

3. **Apply.** Change each touchpoint following the repo it lives in: a branch and PR where that repo requires one,
   a direct edit for plain host files. A portfolio entry copies the frontmatter and tone of an existing sibling entry.
   On a rename, search every registry file for the old name, path and URL; an old name left behind is a stale row.
   On a shared or production host, change list files only and leave running services as they are.

4. **Verify.** Re-run the audit. Done when every row reads *done*, and every PR opened is listed with its full URL.
