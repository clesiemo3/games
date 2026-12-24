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
  echo "== $game"
  (cd "$game" && npm ci --no-audit --no-fund && npm test && npm run build)
  cp -R "$game/dist" "_site/$game"
  node scripts/check-preview.mjs "_site/$game" "$site$game/"
  grep -q "/games/$game/" home/index.html || { echo "ERROR: $game is missing from home/index.html" >&2; exit 1; }
done
