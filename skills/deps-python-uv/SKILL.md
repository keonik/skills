---
name: deps-python-uv
description: Survey, audit, upgrade and validate Python dependencies managed by uv (a pyproject.toml with a uv.lock) — selective uv lock upgrades, upper bounds below the next major, constraint-dependencies for transitives, pip-audit on the exported lock, and frozen installs in images. Use for any dependency update, CVE fix or upgrade sweep in a uv project; not for pip-tools, Poetry or requirements.txt. Follow deps-policy for what counts as done and how deep to validate.
---

# Dependencies in a uv project

Mechanics only. **deps-policy** decides scope, tiers and what's done; the project's Run and validate steps
supply the gate commands (often `uv run ruff check . && uv run mypy . && uv run pytest`). Run from the project directory.

## Survey

- `uv lock --upgrade --dry-run`: what a full re-lock would move. **Never apply it as is**: without upper bounds
  it crosses majors silently (e.g. `mcp>=1.2.0` resolving to 2.x).
- `uv export --frozen --no-hashes --all-groups --no-emit-project > req.txt && uvx pip-audit --disable-pip --no-deps -r req.txt`:
  advisories for exactly what's locked. A bare `uvx pip-audit` audits pip-audit's own environment.
- Changelogs: the package's repository releases or PyPI history. Some packages use calendar versions
  (`structlog` 25 → 26 is a year, not a breaking change): read the notes, not the number.

## Update

- Move only what you mean to: `uv lock --upgrade-package <pkg>` (repeat the flag per package). Transitives
  follow their parents.
- **Every direct dependency carries an upper bound below its next major**: `mcp>=1.30,<2`. For a 0.x package
  that's below the next minor (`uvicorn>=0.54,<0.55`). With caps, a re-lock can never cross a major; raising
  a floor keeps the cap, and lifting a cap is the major upgrade itself.
- Raise the floor to the version you lock, so a re-lock can't fall back.
- **Transitive** pinned by a parent: `[tool.uv] constraint-dependencies = ["pkg>=fixed"]`, and name the parent
  in the PR. Prefer the parent's next release that allows the fix. A constraint stays inside the parent's range;
  forcing past it takes `override-dependencies`, which needs deps-policy's **Overrides** proof.
- `uv lock --check` afterwards: the lock must match `pyproject.toml`.
- Images should install with `uv sync --frozen`, so the lock, not the ranges, decides what ships.

## Validate

- `uv sync`, then the project's checks (ruff, mypy, pytest), on this branch and on main if anything fails.
  Note new deprecation warnings from upgraded libraries in the PR.
- `docker build` the image, since a changed lock changes what it installs even if the Dockerfile didn't change.
