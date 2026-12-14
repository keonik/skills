#!/usr/bin/env bash
set -euo pipefail
base=$(git merge-base "${1:-origin/main}" HEAD)
git diff --numstat "$base" | awk '
  $1 == "-" { next }
  {
    path = $3
    if (path ~ /comment-baseline\.json$/) b = "baseline"
    else if (path ~ /(^|\/)(adr|decisions)\//) b = "adr"
    else if (path ~ /(\.test\.|\.spec\.|(^|\/)(tests?|__tests__)\/)/) b = "tests"
    else b = "source"
    add[b] += $1; del[b] += $2; add["total"] += $1; del["total"] += $2
  }
  END {
    printf "| Bucket | Added | Removed | Net |\n|---|---|---|---|\n"
    split("source tests adr baseline total", order, " ")
    for (i = 1; i <= 5; i++) {
      k = order[i]
      printf "| %s | +%d | -%d | %+d |\n", k, add[k], del[k], add[k] - del[k]
    }
    net = add["total"] - del["total"]
    printf "\nNet: %s %d lines.\n", (net <= 0 ? "down" : "up"), (net < 0 ? -net : net)
  }'
