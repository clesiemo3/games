#!/usr/bin/env bash
# Tests and builds every game into _site/, with the listing page at the top.
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf _site && mkdir _site
site="https://clesiemo3.com/games/"
cp -R home/. _site/
node scripts/check-preview.mjs _site "$site"
for package in */package.json; do
  game="$(dirname "$package")"
  # The day and commit that last changed this game. The game knows its own, and version.json tells which one is out (shared/updates.ts).
  export VITE_BUILD="$(git log -1 --format='%cs %h' -- "$game" shared ':!*.md' ':!*/test/*' ':!*.test.ts')"
  echo "== $game $VITE_BUILD"
  (cd "$game" && npm ci --no-audit --no-fund && npm test && npm run build)
  cp -R "$game/dist" "_site/$game"
  echo "{\"version\":\"$VITE_BUILD\"}" > "_site/$game/version.json"
  node scripts/check-preview.mjs "_site/$game" "$site$game/"
  grep -q "/games/$game/" home/index.html || { echo "ERROR: $game is missing from home/index.html" >&2; exit 1; }
done
