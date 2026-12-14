#!/usr/bin/env bash
# Print the Bun version the project pins: packageManager, else a Dockerfile's ARG BUN_VERSION or oven/bun tag,
# else CI's bun-version, else .bun-version, else the local one (and say so on stderr). Run from the repo root.
# `|| true`: a pin site that isn't there must not end the caller under set -e.
set -euo pipefail
v='[0-9]+\.[0-9]+(\.[0-9]+)?'
pm=$(bun -e 'console.log(require("./package.json").packageManager?.split("@")[1] ?? "")')
[ -n "$pm" ] || pm=$(git grep -hoE "(BUN_VERSION=[\"']?|oven/bun:)$v" -- '*Dockerfile*' | head -1 | grep -oE "$v\$" || true)
[ -n "$pm" ] || pm=$(git grep -hoE "bun-version: *[\"']?$v" -- .github/workflows .gitlab-ci.yml | head -1 | grep -oE "$v\$" || true)
[ -n "$pm" ] || pm=$(grep -oE "^$v" .bun-version 2>/dev/null || true)
[ -n "$pm" ] || { pm=$(bun --version); echo "no Bun pinned (packageManager, Dockerfile, CI or .bun-version); using local $pm" >&2; }
echo "$pm"
