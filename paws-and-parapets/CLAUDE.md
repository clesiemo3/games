# Paws & Parapets (folder: paws-and-parapets)
An original tower defense game: cats dressed as fantasy classes guard a cardboard castle of treats. TypeScript and Vite, 2D canvas, all art is SVG text, no game library.

## Rules for this project
- No ads, purchases, tracking or network calls, apart from the optional sign-in, a problem report the player sends, and a look at `version.json` when they check for updates or open the report form (`../shared/`). No pressure to come back.
- Generic fantasy words only. No name, logo, rule text or creature that belongs to another game.
- Midna, Lene, Toby, Cassian, Chego and Triscuit are real cats; Winston (Scottish terrier), Umbreon and Buster (black labs) are real dogs. Umbreon is always a plain lab, never the game character of that name. The other six cats are made up. She: Midna, Lene, Triscuit, Umbreon. He: Toby, Cassian, Chego, Winston, Buster.
- Nobody is ever hurt: beaten enemies run off, nod off or go up in fluff.
- Ask before committing or publishing.

## Where things are
- `src/data.ts`: every hero, enemy and ability with its numbers. `src/maps.ts`: the 27 maps in 6 regions, waves (`c5+d8 l3`), endless mode, and each map's own rule (`tide`, `wind`, `beam`, `zones`, `buried`, `opens`, `hides`, `tunnel`). `src/path.ts`: smooth paths.
- `src/sim.ts`: the rules, with no drawing. `step(g)` is one 60th of a second; what happened is left in `g.events` for `src/draw.ts` and `src/sound.ts`.
- `src/art-heroes.ts` (`COATS` comes from Catnap Quilt), `art-foes.ts`, `art-world.ts`: drawings. `src/ground.ts` paints the still background once, `src/sprites.ts` turns SVG into small pictures for one map at a time.
- `src/feats.ts`: 22 achievements, exactly 500 points. `g.notes` in `sim.ts` counts what they need; a battle saved before it existed cannot earn those.
- Another game draws with `heroPicture`, `COATS` and the first enemies: add exports, never rename or change them.
- `src/main.ts`: screens, touch, panel. `src/store.ts`: saves. A battle is saved between waves only.
- "Report a problem" and "Check for updates" (`reports` and `updates` in `src/main.ts`, code in `../shared/`) are in "Your progress" and the battle menu, which opens again afterwards. `reports.note` writes down the whole battle at the start of each wave, and every order given. The battle stands still while the form is open (`reports.open`). `test/stranger.test.ts` puts code in every part of a save, since a save can come from somebody else: a new part must be checked when read.

## How play works
- Nine lives. 8 or 9 left is three stars, 5 to 7 two, fewer one. Each extra copy of a class costs 25% more, which keeps mixed parties best.
- Buying takes three taps (cushion, cat, Place). A specialty and a sale each need a second tap, and buttons ignore taps for a moment after the panel changes.
- Full price back until the next wave starts, then 80%. Moving is free.

## Levels and rewards
- Maps 1 to 12 keep their feel. Mochi and Pickle (maps 13 and 18) join the shop only once map 12 is reached. Endless still opens at map 12, so nobody loses it.
- The Fighter's job: hold a crowd, hit all of it with one swing (from level 2, or map 1 plays itself on Tiny Tiger), and let friends hit whoever is held harder (`open`). The Conjurer's mice trip enemies up, and a Bard's note ends zoomies: both are there so that Tiny Tiger rewards a mixed party.
- Rogue and Barbarian have partners (`beside` in `sim.ts`): near Fern or Soba the Rogue leaps at flyers (70% force) and he pounces further on anyone held or slowed; right next to Toby the Barbarian spins wider. Do not let them end zoomies or give the Rogue flyers next to Toby: claw teams and careless play then win too much on Tiny Tiger.
- What a hero is worth: put the hero early (3rd to 6th) in many random mixed parties and compare with the same party without. Leaving somebody out of a fixed plan says little if that hero is bought tenth. Worth is relative: lifting one lowers the others.
- When comparing heroes, always give the simulated party a Ranger and a Wizard first: without anybody who can hit flyers, everything else looks weak. A reach that changes also moves where the automatic players sit.
- Tiny Tiger rewards control: whoever is slowed, held or stopped in the middle of its zoomies is puffed out for 8 seconds (`tired`: slower, and hits count 1.8 times).
- `LEVELS` in `src/data.ts`: Kitten (gentle), House Cat (normal, and must stay as it is), Alley Cat (cardboard hats), Tiny Tiger (zoomies). The harder two add one group of enemies to each wave (`mixed` in `src/maps.ts`), start with fewer lives, and give the dogs a trick at half strength. Endless uses the level picked for that map.
- Stars are saved per map and level: `4` is House Cat, `4k`, `4a` and `4t` the others. A House Cat win also fills in Kitten. A win on any level opens the next map; Alley Cat and Tiny Tiger open per map by winning the level before.
- `src/rewards.ts`: looks earned with stars. Never sell them, never let them change a battle.

## Checking
- `npm test`, then `npm run build`. `npm run dev` serves it on port 5195. `npm run balance` prints how the automatic players do on every map; `npm run levels` does the same for all four levels. Run both after changing any number. `test/far.test.ts` wants two winning plans of five on every new map and level. `npm run pictures` redraws the link preview and icon (Mac only).
- `/sheet.html?part=heroes` (or `foes`, `world`) shows every drawing. `window.qa` in development: `qa.unlock()`, `qa.go(12)`, `qa.put([['wizard', 0, 4, 1]])`, `qa.wave(5)`, `qa.skip(20)`, `qa.win()`.
- Memory in Safari's engine on Dec 25 2026: page peak 228 MB on map 27 full of level 4 cats at 412x760, processor 11%.
