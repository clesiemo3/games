# Thimble & Tome: where it stands and what is next
Written December 24, 2026. Published December 24, 2026.

Merge game: sewing, cross stitch and books, restoring an old library. 8 chains, 63 items, 5 chapters, 20 repairs, 59 story requests, endless requests after the ending. No energy, no way to lose.
## Feedback so far
None on this game yet.
## Left to do
- Have someone who likes merge games play it: length (guessed 1 to 1.5 hours), difficulty, whether the board ever feels tight.
- The page peaked at 330 MB when a script skipped through the last chapter; normal play stayed under 215 MB. Watch this if art is added.
## Ideas
- If it is too easy: an optional cosy or tidy mode with fewer free squares, never timers.
- More sampler pictures and a second building or season after the ending.
- Show the item guide's next unknown step as a silhouette.

## Stress tests, December 24, 2026
35 damaged saves opened; 7,700 rough actions, no errors; 14,358 moves in one game, save stayed under 5 KB. Storage failing, hiding mid-move, Back, and lost graphics (3D games) were part of it. Sounds, real phones and Chrome were not.

## Still to check (same for every game)
- Play it on a real Galaxy or Pixel, and on a friend's iPhone.
- Listen to the sounds. Choose music by ear, public domain first.
- A push to `main` publishes, so ask first. After a notable update, refresh the places listed in `../README.md`.

## Start a fresh session
Open it on this folder, say what to change, and point it at this file and `CLAUDE.md`. Preview server: `merge` (port 5191). Check with `npm test`, `npm run build`, then `../../tools/phone-check http://localhost:5191/`. Stress tests: `../../tools/stress/run.sh saves` and `../../tools/stress/run.sh play` (all five servers running).
