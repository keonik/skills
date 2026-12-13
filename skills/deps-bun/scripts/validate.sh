#!/usr/bin/env bash
# Done-gate plus the unit tests of the named workspaces, judged against origin/main (or origin/$DEPS_BASE).
#
#   bash validate.sh [--gate '<command>']... [--no-format] [--dry-run] <dir>...
#   e.g. validate.sh --gate 'bun run build' client server shared
#
# Format, lint and typecheck gates are the project's own: a package.json script by its usual name, else the
# tool its config file names (Biome, ESLint, oxfmt, oxlint), else the defaults: `bun fmt --check` (which reads
# .prettierrc), `bun check`, and oxlint (Bun has no linter yet).
# Format is checked, never written, and only on files this branch changes. --gate adds more project commands
# (build, standards); this script adds `bun dedupe --check` and a frozen install. A gate that also fails on
# the base branch is reported, not failed. Everything runs on the Bun the project pins (packageManager, else
# a Dockerfile, CI or .bun-version), never the local binary (it may be a canary). Test failures are compared
# by name with the same suites on the base branch, run the same way in a scratch worktree and cached per base
# commit; only failures this branch adds fail the run.
# --dry-run prints what would run (Bun, base branch, every gate, test dirs) and exits before running any of it.
# A <dir> with a `test` script runs it (vitest or bun test, detected); one without runs `bun test ./<dir>` from the root.
set -euo pipefail
export LC_ALL=C
cd "$(git rev-parse --show-toplevel)"
here="$(cd "$(dirname "$0")" && pwd)"

gates=()
format=1
dry=0
while [ $# -gt 0 ]; do
	case $1 in
		--gate) gates+=("$2"); shift 2 ;;
		--no-format) format=0; shift ;;
		--dry-run) dry=1; shift ;;
		*) break ;;
	esac
done
dirs=("$@")
trunk=${DEPS_BASE:-main} # the branch MRs target; set DEPS_BASE when it isn't main

# Bun loads a root .env into every test process, so a checkout with one tests different code paths than one without.
[ -e .env ] && { echo "A root .env changes what the tests exercise; move it aside while validating." >&2; [ "$dry" = 1 ] || exit 2; }

# The project's Bun: packageManager, else a Dockerfile's ARG BUN_VERSION or oven/bun tag, else CI's bun-version,
# else .bun-version, else the local one (and say so). `|| true`: a pin site that isn't there must not end the script.
v='[0-9]+\.[0-9]+(\.[0-9]+)?'
pm=$(bun -e 'console.log(require("./package.json").packageManager?.split("@")[1] ?? "")')
[ -n "$pm" ] || pm=$(git grep -hoE "(BUN_VERSION=|oven/bun:)$v" -- '*Dockerfile*' | head -1 | grep -oE "$v\$" || true)
[ -n "$pm" ] || pm=$(git grep -hoE "bun-version: *[\"']?$v" -- .github/workflows .gitlab-ci.yml | head -1 | grep -oE "$v\$" || true)
[ -n "$pm" ] || pm=$(grep -oE "^$v" .bun-version 2>/dev/null || true)
[ -n "$pm" ] || { pm=$(bun --version); echo "no Bun pinned (packageManager, Dockerfile, CI or .bun-version); using local $pm" >&2; }
stable=$(bunx "bun@$pm" -e 'console.log(process.execPath)')
# bunx's binary may be named bun.exe, so PATH needs a shim called bun.
shim=$(mktemp -d); ln -s "$stable" "$shim/bun"; export PATH="$shim:$PATH"
[ "$(bun --revision)" = "$("$stable" --revision)" ] || { echo "could not put bun $pm first on PATH" >&2; exit 2; }
echo "bun $(bun --revision)"

# A suite that hangs (a leaked server, an open handle) must not stall an unattended run.
limit=${DEPS_TEST_TIMEOUT:-900}
bun() { if [ "${1:-}" = test ] || [ "${2:-}" = test ]; then perl -e 'alarm shift; exec @ARGV' "$limit" "$shim/bun" "$@"; else "$shim/bun" "$@"; fi; }

run_tests() { # <checkout> <outdir>: one JUnit report and one .fails list per dir
	local co=$1 out=$2 d f
	mkdir -p "$out"
	for d in "${dirs[@]}"; do
		f="$out/$(echo "$d" | tr / _)"
		if [ -f "$co/$d/package.json" ] && grep -q '"test"' "$co/$d/package.json"; then
			if grep -q '"test": *"vitest' "$co/$d/package.json"; then
				(cd "$co/$d" && bun run test --reporter=junit --outputFile="$f.xml") >"$f.log" 2>&1 || true
			else
				(cd "$co/$d" && bun run test --reporter=junit --reporter-outfile="$f.xml") >"$f.log" 2>&1 || true
			fi
		else
			(cd "$co" && bun test "./$d" --reporter=junit --reporter-outfile="$f.xml") >"$f.log" 2>&1 || true
		fi
		[ -s "$f.xml" ] || { echo "$d: no test report (hung past ${limit}s, or crashed), see $f.log" >&2; return 1; }
		bun "$here/junit-fails.ts" "$f.xml" >"$f.fails"
	done
}

git fetch -q origin "$trunk"
sha=$(git rev-parse --short "origin/$trunk")
repo=$(basename "$(git rev-parse --show-toplevel)")
cache="${XDG_CACHE_HOME:-$HOME/.cache}/deps-baseline/$repo/$sha"
base="${TMPDIR:-/tmp}/deps-baseline-$repo-$sha"
trap '[ -d "$base" ] && git worktree remove --force "$base"' EXIT
base_ready() {
	[ -d "$base" ] || { git worktree add -q --detach "$base" "origin/$trunk" && (cd "$base" && bun install --frozen-lockfile >/dev/null 2>&1); }
}

script() { # first of the named package.json scripts that exists, as a command
	local n
	for n; do bun -e 'process.exit(require("./package.json").scripts?.[process.argv[1]] ? 0 : 1)' "$n" && { echo "bun run $n"; return; }; done
	return 1
}
check_script() { # a `format`/`fmt` script counts only when it checks rather than writes
	local n
	for n; do bun -e 'process.exit(/--check\b/.test(require("./package.json").scripts?.[process.argv[1]] ?? "") ? 0 : 1)' "$n" && { echo "bun run $n"; return; }; done
	return 1
}
cfg() { compgen -G "$1" >/dev/null; } # a config file matching the glob exists

# This branch's own changes, committed or not: from the fork point, so main's newer commits don't count.
changed=$(git diff --name-only --diff-filter=d "$(git merge-base "origin/$trunk" HEAD)" -- . ':!bun.lock' | xargs)
fmt=$(script format:check fmt:check check:format prettier:check || check_script format fmt) ||
	if [ -z "$changed" ]; then fmt=""
	elif cfg 'biome.json*'; then fmt="bunx biome format --files-ignore-unknown=true $changed"
	elif cfg '.oxfmtrc*'; then fmt="bunx oxfmt --check $changed"
	else fmt="bun fmt --check --no-script $changed"; fi # bun fmt reads .prettierrc itself
lint=$(script lint) ||
	if cfg 'biome.json*'; then lint="bunx biome lint ."
	elif cfg 'eslint.config.*' || cfg '.eslintrc*'; then lint="bunx eslint ."
	else lint="bunx oxlint"; fi # reads .oxlintrc when there is one # ponytail: Bun has no linter yet; switch to bun lint when it ships
types=$(script typecheck type-check check:types types tsc) || types="bun check --no-script ."
[ "$format" = 1 ] || fmt=""

if [ "$dry" = 1 ]; then
	echo "base: origin/$trunk $sha"
	echo "changed: ${changed:-none}"
	seen=""
	for step in "$fmt" "$lint" "$types" ${gates[@]+"${gates[@]}"} "bun dedupe --check" "bun install --frozen-lockfile"; do
		[ -n "$step" ] || continue
		case " $seen " in *"|$step|"*) continue ;; esac; seen+=" |$step|"
		echo "would run: $step"
	done
	for d in ${dirs[@]+"${dirs[@]}"}; do echo "would test: $d (against origin/$trunk, timeout ${limit}s)"; done
	exit 0
fi

seen=""
for step in "$fmt" "$lint" "$types" ${gates[@]+"${gates[@]}"} "bun dedupe --check" "bun install --frozen-lockfile"; do
	[ -n "$step" ] || continue
	case " $seen " in *"|$step|"*) continue ;; esac; seen+=" |$step|" # a --gate the detection already found
	if bash -c "$step" >/dev/null 2>&1; then echo "ok: $step"; continue; fi
	base_ready
	if (cd "$base" && bash -c "$step") >/dev/null 2>&1; then echo "FAIL: $step" >&2; exit 1; fi
	echo "warn: $step fails on $trunk too; not this branch's doing"
done
[ ${#dirs[@]} -eq 0 ] && exit 0

need=0
for d in "${dirs[@]}"; do [ -f "$cache/$(echo "$d" | tr / _).fails" ] || need=1; done
if [ "$need" = 1 ]; then
	echo "baseline: origin/$trunk $sha"
	base_ready
	run_tests "$base" "$cache"
fi

out=$(mktemp -d)
run_tests "$PWD" "$out"
status=0
for d in "${dirs[@]}"; do
	f=$(echo "$d" | tr / _)
	new=$(comm -13 "$cache/$f.fails" "$out/$f.fails")
	echo "$d: $(wc -l <"$out/$f.fails" | tr -d ' ') failing, $trunk $(wc -l <"$cache/$f.fails" | tr -d ' ')"
	[ -z "$new" ] || { echo "  new on this branch:"; echo "$new" | sed 's/^/    /'; status=1; }
done
echo "reports: $out"
exit $status
