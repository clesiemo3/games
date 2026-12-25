#!/usr/bin/env bash
# Runs every test of every game, all games at once.   scripts/test-all.sh [commit]
# With a commit, it tests a clean copy of that commit, so a file that was never committed is noticed.
set -uo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)" from="$(cd "$(dirname "$0")/.." && pwd)"
work="$(mktemp -d)"; trap 'rm -rf "$work"' EXIT
if [ $# -gt 0 ]; then
  from="$work/copy"; mkdir "$from"
  git -C "$here" archive "$1" | tar -x -C "$from" || { echo "Could not copy $1" >&2; exit 1; }
fi
unset ESSENTIAL GIT_DIR GIT_INDEX_FILE GIT_WORK_TREE
names=() jobs=() bad=0
for package in "$from"/*/package.json; do
  [ -f "$package" ] || continue
  game="$(basename "$(dirname "$package")")"
  [ -d "$here/$game/node_modules" ] || (cd "$here/$game" && npm ci --no-audit --no-fund >/dev/null) || { echo "$game: npm ci failed" >&2; exit 1; }
  [ "$from" = "$here" ] || ln -s "$here/$game/node_modules" "$from/$game/node_modules"
  (cd "$from/$game" && npm test) >"$work/$game.txt" 2>&1 &
  names+=("$game"); jobs+=("$!")
done
[ "${#names[@]}" -gt 0 ] || { echo "No games found" >&2; exit 1; }
for i in "${!names[@]}"; do
  if wait "${jobs[$i]}"; then echo "ok      ${names[$i]}: $(sed -nE 's/^[^ ]+ pass ([0-9]+)/\1/p' "$work/${names[$i]}.txt") tests"
  else bad=1; echo "FAILED  ${names[$i]}"; tail -40 "$work/${names[$i]}.txt"; fi
done
exit "$bad"
