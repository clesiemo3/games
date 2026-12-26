# Thrice Nice: where it stands and what is next
Written December 24, 2026. Published December 24, 2026.

Match-three: 100 levels, endless, a daily board, achievements, four themes that switch at any time (all stay). Levels 31 to 100 and Winter Window were published December 26.
## Feedback so far
- Drops were too fast: now almost twice as long (`fall` in `src/view.ts`).
- Hints came too soon: now after 5 seconds without a move (`THINK` in `src/main.ts`). Only the first swap of level 1 shows at once.
- Idle fidgets looked like hints: now every 4 to 8 seconds instead of 1 to 2, and never while a hint shows (`nudge` in `src/view.ts`).
- Runaway chains: `settle` in `src/rules.ts` stops after 80 rounds and the end show after 6. Longest chain in 435,308 simulated swaps: 22.
- Earned currency for extra moves: advised against, since extra moves are already free after two losses on a level.
## Left to do
- Play the new levels and say which drag or are too easy. A careful simulated player wins 63% to 100% of first tries.
- Confirm the new speed feels right. If not, change the two numbers in `at` in `fall`.
## Ideas
- A speed setting (calm or quick).
- Another theme: potion shelf, farmers' market, retro diner, space junk.
- A shareable result for the daily board.

## Stress tests, December 24, 2026
35 damaged saves opened; 6,200 rough actions, no errors; a score of a billion still displays. Storage failing, hiding mid-move, Back, and lost graphics (3D games) were part of it. Sounds, real phones and Chrome were not.

## Still to check (same for every game)
- Play it on a real Galaxy or Pixel, and on a friend's iPhone.
- Listen to the sounds. Choose music by ear, public domain first.
- A push to `main` publishes, so ask first. After a notable update, refresh the places listed in `../README.md`.

## Start a fresh session
Open it on this folder, say what to change, and point it at this file and `CLAUDE.md`. Preview server: `match` (port 5192). Check with `npm test`, `npm run build`, then `../../tools/phone-check http://localhost:5192/`. Stress tests: `../../tools/stress/run.sh saves` and `../../tools/stress/run.sh play` (all five servers running).
