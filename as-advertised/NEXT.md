# As Advertised: where it stands and what is next
Published December 24, 2026. This describes the holiday update of December 25, 2026.

Toy soldiers on a road, sliding left and right and firing by themselves. 40 stages in 8 chapters and 7 places, an endless road with 8 perks, coin upgrades, 21 achievements.
## Feedback so far
- Long walk at the end, a jitter that recentred the squad, too easy, gates too obvious: all changed. Jimmy finished the 16 stages in a few hours and asked for more, and for perks to help on the endless road: added December 25, 2026, not yet played by a person.
## Left to do
- Play the new stages. The simulated average player wins about 90% early, 70% around stage 16 and 55% at the end. Stage 33 was down to luck (a careful player won about 70%): not the parcels, but whether the only popper crate broke in time. Changed December 26, 2026 there and on 19, 23, 30, 34, 35 and 38; careful players now win about 83 to 89% of those, average ones 60 to 70%. Not yet played by a person.
- Check that parcels, trades and the gate stamp button can be read and reached in time on a phone, with one thumb.
- Endless, simulated, all upgrades: about 2300 m without perks, 5200 m with all of them (10 to 15 minutes). All perks cost about 19,500 coins; a run pays about 800, later 3000.
## Undecided
- A "send in reinforcements" button for coins, once per run. Offered, not answered; the Second wind perk covers part of it.
## Ideas
- A daily road from the date, more temporary powers, squad hats as cosmetic rewards.

## Stress tests, December 24, 2026
34 damaged saves opened; 5,300 rough actions, no errors. Memory peaked at 440 MB in one of two runs that crammed minutes of play into each second; 160 stage changes stayed at 216 MB, so no leak was found. After the holiday update phone-check peaked at 344 MB on the busiest new stage; the stress tests, repeated with several seeds, peaked under 400 MB after two memory fixes. Storage failing, hiding mid-move, Back, and lost graphics (3D games) were part of it. Sounds, real phones and Chrome were not.

## Still to check (same for every game)
- Play it on a real Galaxy or Pixel, and on a friend's iPhone.
- Listen to the sounds. Choose music by ear, public domain first.
- A push to `main` publishes, so ask first. After a notable update, refresh the places listed in `../README.md`.

## Start a fresh session
Open it on this folder, say what to change, and point it at this file and `CLAUDE.md`. Preview server: `runner` (port 5193). Check with `npm test`, `npm run build`, then `../../tools/phone-check http://localhost:5193/`. Stress tests: `../../tools/stress/run.sh saves` and `../../tools/stress/run.sh play` (all five servers running).
