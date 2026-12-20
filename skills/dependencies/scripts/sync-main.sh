#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
cd "$(git rev-parse --show-toplevel)"
pm=$(bash "$here/bun-pin.sh")
bun_() { bunx "bun@$pm" "$@"; }
trunk=${DEPS_BASE:-main}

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
