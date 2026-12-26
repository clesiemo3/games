# Thimble & Tome: where it stands and what is next
Written December 24, 2026. Published December 24, 2026; the second part and achievements were added December 25 (published December 26).

Merge game: sewing, cross stitch and books, restoring an old library, then the Lamp House across the water. 12 chains, 11 chapters, 44 repairs, 138 story requests, 21 achievements, endless requests after the ending. No energy, no way to lose.
## Feedback so far
None on this game yet.
## Measured, December 25, 2026
- A sensible simulated player needs about 5,200 moves: 2,385 for chapters 1 to 5, 2,830 for 6 to 11. It never has to put anything back; free squares are 16 to 28 in the middle, 9 at the tightest (chapter 11).
- Page memory peaked at 209 MB in random play from late saves, processor under 20%. A script that skips the whole story inside the page reaches 400 MB; no player does that.
## Left to do
- Have someone who likes merge games play it: length (guessed 3 hours or more), whether part two feels too easy, whether twelve chains feel like clutter.
## Ideas
- If it is too easy: an optional tidy mode with fewer free squares, never timers.
- A third house, or seasons for the two there are.

## Still to check (same for every game)
- Play it on a real Galaxy or Pixel, and on a friend's iPhone.
- Listen to the sounds. Choose music by ear, public domain first.
- A push to `main` publishes, so ask first. After a notable update, refresh the places listed in `../README.md`.

## Start a fresh session
Open it on this folder, say what to change, and point it at this file and `CLAUDE.md`. Preview server: `merge` (port 5191). Check with `npm test`, `npm run build`, then `../../tools/phone-check http://localhost:5191/`. Stress tests: `../../tools/stress/run.sh saves` and `../../tools/stress/run.sh play` (all five servers running).
