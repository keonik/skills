#!/usr/bin/env bash
# Changed filenames reach the format gate as literal arguments. Bun is stubbed, so this runs offline.
set -euo pipefail
script=$(cd "$(dirname "$0")" && pwd)/validate.sh
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
export BUN_ARGS="$tmp/args" XDG_CACHE_HOME="$tmp/cache" TMPDIR="$tmp"
fail() { echo "FAIL: $*" >&2; exit 1; }

mkdir "$tmp/bin"
cat >"$tmp/bin/bun" <<'STUB'
#!/usr/bin/env bash
case $1 in
	-e) case $2 in *packageManager*) echo 1.3.0 ;; *) exit 1 ;; esac ;;
	fmt) shift 3; printf '%s\n' "$@" >"$BUN_ARGS" ;;
	--revision) echo stub ;;
esac
STUB
printf '#!/usr/bin/env bash\necho "%s"\n' "$tmp/bin/bun" >"$tmp/bin/bunx"
chmod +x "$tmp/bin/bun" "$tmp/bin/bunx"
export PATH="$tmp/bin:$PATH"

git init -q --bare "$tmp/origin"
git init -q "$tmp/repo" && cd "$tmp/repo"
git config user.name t && git config user.email t@example.com && git config commit.gpgsign false
echo '{"packageManager":"bun@1.3.0"}' >package.json
git add -A && git commit -qm base
git remote add origin "$tmp/origin" && git push -q origin HEAD:main && git fetch -q origin

names=('a$(touch PWNED).ts' 'b c.ts' 'd;touch PWNED.ts' 'é.ts' '--config=evil.cjs' '~root')
for n in "${names[@]}"; do echo x >"./$n"; done
git add -A && git commit -qm change

bash "$script" >"$tmp/out" 2>&1 || fail "validate.sh failed: $(cat "$tmp/out")"
[ -z "$(find . -name 'PWNED*' -not -path './.git/*')" ] || fail "a filename ran as a command"
[ "$(LC_ALL=C sort "$BUN_ARGS")" = "$(printf './%s\n' "${names[@]}" | LC_ALL=C sort)" ] || fail "formatter got: $(cat "$BUN_ARGS")"

echo x >"it's.ts" && git add -A && git commit -qm apostrophe
bash "$script" >"$tmp/out" 2>&1 || fail "an apostrophe in a filename broke validate.sh: $(cat "$tmp/out")"
grep -qxF "./it's.ts" "$BUN_ARGS" || fail "formatter got: $(cat "$BUN_ARGS")"
bash "$script" --dry-run >"$tmp/out" 2>&1 || fail "dry run failed: $(cat "$tmp/out")"
grep -q 'bun lint --no-script' "$tmp/out" || fail "a repo with no linter did not default to bun lint: $(cat "$tmp/out")"
! grep -q oxlint "$tmp/out" || fail "a repo with no linter defaulted to oxlint: $(cat "$tmp/out")"
echo "validate.sh: ok"
