# As Advertised: where it stands and what is next
Written December 24, 2026. Published December 24, 2026.

Toy soldiers on a road, sliding left and right and firing by themselves. 16 stages in 4 places, endless road, coin upgrades.
## Feedback so far
- Long walk at the end, a jitter that recentred the squad, too easy, gates too obvious: all changed. The jitter was a real mouse bug; a second bug blanked one frame.
- Gates now vary in width and can be missed; double fire, shield, freeze and coin rush last 4 to 7 seconds.
## Left to do
- Play again for difficulty. The simulated average player wins about 95% early and 50 to 75% on the last five stages. Stages 11 and 14 are easier than their neighbours.
- Trade gates show four short lines: check they can be read in time on a phone.
## Undecided
- A "send in reinforcements" button for coins, once per run. Offered, not answered. Spare soldiers already come free after two losses in a row.
## Ideas
- A daily road from the date, more temporary powers, a fifth place, squad hats as cosmetic rewards.

## Stress tests, December 24, 2026
34 damaged saves opened; 5,300 rough actions, no errors. Memory peaked at 440 MB in one of two runs that crammed minutes of play into each second; 160 stage changes stayed at 216 MB, so no leak was found. Measure again after adding art. Storage failing, hiding mid-move, Back, and lost graphics (3D games) were part of it. Sounds, real phones and Chrome were not.

## Still to check (same for every game)
- Play it on a real Galaxy or Pixel, and on a friend's iPhone.
- Listen to the sounds. Choose music by ear, public domain first.
- A push to `main` publishes, so ask first. After a notable update, refresh the places listed in `../README.md`.

## Start a fresh session
Open it on this folder, say what to change, and point it at this file and `CLAUDE.md`. Preview server: `runner` (port 5193). Check with `npm test`, `npm run build`, then `../../tools/phone-check http://localhost:5193/`. Stress tests: `../../tools/stress/run.sh saves` and `../../tools/stress/run.sh play` (all five servers running).
