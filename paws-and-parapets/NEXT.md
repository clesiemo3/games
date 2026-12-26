# Paws & Parapets: where it stands and what is next
Written December 25, 2026. Published December 24, 2026, holiday update December 25.

Tower defense with cat heroes. 27 maps in 6 regions, endless mode, 12 heroes, 21 enemies including 3 dogs and 3 other bosses, four levels, 324 stars, 18 looks, 22 achievements.
## Holiday update
- New: The Snowy Village (13 to 17), The Windy Seaside (18 to 22), The Land of Nod (23 to 27), Mochi the Paladin, Pickle the Artificer, nine enemies, one new idea on every map.
- Tuned December 26: Fighter, Conjurer and Bard got clearer jobs and the Paladin a heavier hammer. On Tiny Tiger, random mixed parties went from winning 63% to 74%, attack-only ones stayed at about 45%.
- Also December 26: the Rogue pounces further on held or slowed enemies, ignores shells and leaps at flyers near Fern or Soba; the Barbarian spins wider right next to Toby. Prices unchanged. In a random mixed party on Tiny Tiger the Rogue is now worth -1.3 win points (was -2.6) and the Barbarian +0.2 (was -3.3), each with about 1.6 points of chance. Careless play there still wins only about 6 of 144. A stronger version (ending zoomies, flyers next to Toby) was dropped: claw teams went from 86 to 123 wins of 135. Harder than before on Tiny Tiger: map 21 and 27 for claws, 26 for mixed parties; every map can still be won.
## Left to do
- Worth the least on Tiny Tiger in a random mixed party: Paladin -7, Conjurer -7, Cleric -4 (about 2 points of chance), nearly the same as in the published version. Next step: a clearer job for Paladin and Conjurer. Cheaper cats made careless play win too often.
- Play the new maps by hand. Simulated plans won each of them on every level, but plans are not people: watch 18, 21 and 27 on Tiny Tiger, where only two of five win.
- Crowded boss waves overlap. Listen to the new sounds.
## Ideas
- A hero-of-the-week challenge map without any timer or streak, more specialties.

## Stress tests, December 24, 2026
35 damaged saves opened; 7,700 rough actions, no errors; endless waves up to 160 stayed quick (84 enemies at once). Storage failing, hiding mid-move, Back, and lost graphics (3D games) were part of it. Sounds, real phones and Chrome were not.

## Still to check (same for every game)
- Play it on a real Galaxy or Pixel, and on a friend's iPhone.
- Listen to the sounds. Choose music by ear, public domain first.
- A push to `main` publishes, so ask first. After a notable update, refresh the places listed in `../README.md`.

## Start a fresh session
Open it on this folder, say what to change, and point it at this file and `CLAUDE.md`. Preview server: `tower` (port 5195). Check with `npm test`, `npm run build`, then `../../tools/phone-check http://localhost:5195/`. Stress tests: `../../tools/stress/run.sh saves` and `../../tools/stress/run.sh play` (all five servers running).
