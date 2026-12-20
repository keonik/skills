#!/usr/bin/env bash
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
trunk=${DEPS_BASE:-main}

[ -e .env ] && { echo "A root .env changes what the tests exercise; move it aside while validating." >&2; [ "$dry" = 1 ] || exit 2; }

pm=$(bash "$here/bun-pin.sh")
stable=$(bunx "bun@$pm" -e 'console.log(process.execPath)')
shim=$(mktemp -d); ln -s "$stable" "$shim/bun"; export PATH="$shim:$PATH"
[ "$(bun --revision)" = "$("$stable" --revision)" ] || { echo "could not put bun $pm first on PATH" >&2; exit 2; }
echo "bun $(bun --revision)"

limit=${DEPS_TEST_TIMEOUT:-900}
bun() { if [ "${1:-}" = test ] || [ "${2:-}" = test ]; then perl -e 'alarm shift; exec @ARGV' "$limit" "$shim/bun" "$@"; else "$shim/bun" "$@"; fi; }

run_tests() {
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

script() {
	local n
	for n; do bun -e 'process.exit(require("./package.json").scripts?.[process.argv[1]] ? 0 : 1)' "$n" && { echo "bun run $n"; return; }; done
	return 1
}
check_script() {
	local n
	for n; do bun -e 'process.exit(/--check\b/.test(require("./package.json").scripts?.[process.argv[1]] ?? "") ? 0 : 1)' "$n" && { echo "bun run $n"; return; }; done
	return 1
}
cfg() { compgen -G "$1" >/dev/null; }

changed=$(git diff -z --name-only --diff-filter=d "$(git merge-base "origin/$trunk" HEAD)" -- . ':!bun.lock' |
	while IFS= read -r -d '' f; do printf './%q ' "$f"; done)
fmt=$(script format:check fmt:check check:format prettier:check || check_script format fmt) ||
	if [ -z "$changed" ]; then fmt=""
	elif cfg 'biome.json*'; then fmt="bunx biome format --files-ignore-unknown=true $changed"
	elif cfg '.oxfmtrc*'; then fmt="bunx oxfmt --check $changed"
	else fmt="bun fmt --check --no-script $changed"; fi
lint=$(script lint) ||
	if cfg 'biome.json*'; then lint="bunx biome lint ."
	elif cfg 'eslint.config.*' || cfg '.eslintrc*'; then lint="bunx eslint ."
	else lint="bun lint --no-script"; fi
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
	case " $seen " in *"|$step|"*) continue ;; esac; seen+=" |$step|"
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
