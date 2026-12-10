#!/usr/bin/env bash
# Merge origin/main (or origin/$DEPS_BASE) into the current deps branch. A bun.lock conflict is mechanical and resolved here:
# take main's lock and re-resolve this branch's manifests on top of it. Any other conflict stops the
# merge for a human-reviewed fix (a manifest conflict usually means main already moved the package).
#
#   bash scripts/sync-main.sh
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
# The project's Bun: packageManager, else a pinned oven/bun image, else the local one (and say so).
pm=$(bun -e 'console.log(require("./package.json").packageManager?.split("@")[1] ?? "")')
[ -n "$pm" ] || pm=$(git grep -hoE 'oven/bun:[0-9]+\.[0-9]+\.[0-9]+' -- '*Dockerfile*' | head -1 | cut -d: -f2)
[ -n "$pm" ] || { pm=$(bun --version); echo "no Bun pinned (packageManager or oven/bun image); using local $pm" >&2; }
bun_() { bunx "bun@$pm" "$@"; }
trunk=${DEPS_BASE:-main} # the branch MRs target; set DEPS_BASE when it isn't main

if ! git rev-parse -q --verify MERGE_HEAD >/dev/null; then
	git fetch -q origin "$trunk"
	git merge --no-edit "origin/$trunk" >/dev/null 2>&1 && { echo "merged origin/$trunk cleanly"; exit 0; }
fi

conflicts=$(git diff --name-only --diff-filter=U)
others=$(echo "$conflicts" | grep -vx 'bun.lock' || true)
[ -z "$others" ] || { echo "resolve and git add these, then re-run this script (it handles bun.lock):"; echo "$others"; exit 1; }

if echo "$conflicts" | grep -qx 'bun.lock'; then
	git checkout --theirs bun.lock
	bun_ install >/dev/null
	bun_ dedupe >/dev/null
	git add bun.lock
fi
git commit -q --no-edit
echo "merged origin/$trunk; bun.lock re-resolved on main's"
