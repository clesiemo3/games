# Pocket Void: where it stands and what is next
Written December 24, 2026. Published December 24, 2026.

Steer a hole and swallow targets against the clock. 44 stages in 8 places, 14 of them big maps to search, a daily stage, relaxed mode, 12 holes, 19 achievements.
Stages 21 to 44, the ring of ticks and the achievements were added December 25, 2026 and are not published yet.
## Feedback so far
- The hole now stays in the middle of the screen and the ground moves.
- December 25: pointing up covered the screen with the hand, so fingers now use a joystick. A fixed one was hard to return to, so it appears where the thumb lands; the pause window can fix it left, middle or right. The mouse still points (`src/steer.ts`).
## Left to do
- Play the big maps by hand: is searching fun, is the arrow after 30 s too soon or too late? The simulated searcher wins them with 30% to 70% of the time left.
- Play again: time limits and the 10-second bomb cost were tuned with a simulated player that steers better than a finger.
- At the board's edge up to half the screen shows grass or water. If that bothers, zoom in a little near edges or dress the surroundings.
- One harmless-looking WebGL message (1282) after graphics are lost and restored.
## Ideas
- A two-hole stage. Big maps for the daily stage, from some future date on.

## Stress tests
Repeated December 26 with 44 stages: no errors; saves peak 358 MB, rough play 380 to 435 MB. Sounds, real phones and Chrome were not part of it.

## Still to check (same for every game)
- Play it on a real Galaxy or Pixel, and on a friend's iPhone.
- Listen to the sounds. Choose music by ear, public domain first.
- A push to `main` publishes, so ask first. After a notable update, refresh the places listed in `../README.md`.

## Start a fresh session
Open it on this folder, say what to change, and point it at this file and `CLAUDE.md`. Preview server: `hole` (port 5194). Check with `npm test`, `npm run build`, then `../../tools/phone-check http://localhost:5194/`. Stress tests: `../../tools/stress/run.sh saves` and `../../tools/stress/run.sh play` (all five servers running).
