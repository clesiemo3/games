# Paws & Parapets: where it stands and what is next
Written December 24, 2026. Published December 24, 2026.

Tower defense with cat heroes. 12 maps in 3 regions, endless mode, 10 heroes, 9 enemies, 3 dog bosses.
## Feedback so far
- Difficulty levels to grind: Kitten, House Cat, Alley Cat, Tiny Tiger, picked per map. 144 stars, nine cosmetic looks.
## Left to do
- Play the new levels. Every map and level was won by at least one simulated plan, but Tiny Tiger map 7 by only one of five.
- Tiny Tiger was meant to reward holding enemies back, yet attack-heavy teams still do best.
- Fighter is the weakest hero, about 10% below average. Crowded boss waves overlap.
## Ideas
- Rebalance Tiny Tiger around blockers and slowing.
- A hero-of-the-week challenge map without any timer or streak, more looks, a fourth region.

## Stress tests, December 24, 2026
35 damaged saves opened; 7,700 rough actions, no errors; endless waves up to 160 stayed quick (84 enemies at once). Storage failing, hiding mid-move, Back, and lost graphics (3D games) were part of it. Sounds, real phones and Chrome were not.

## Still to check (same for every game)
- Play it on a real Galaxy or Pixel, and on a friend's iPhone.
- Listen to the sounds. Choose music by ear, public domain first.
- A push to `main` publishes, so ask first. After a notable update, refresh the places listed in `../README.md`.

## Start a fresh session
Open it on this folder, say what to change, and point it at this file and `CLAUDE.md`. Preview server: `tower` (port 5195). Check with `npm test`, `npm run build`, then `../../tools/phone-check http://localhost:5195/`. Stress tests: `../../tools/stress/run.sh saves` and `../../tools/stress/run.sh play` (all five servers running).
