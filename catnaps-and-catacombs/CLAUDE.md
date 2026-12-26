# Catnaps & Catacombs (folder: catnaps-and-catacombs)
An original idle game: the Paws & Parapets cats put a dungeon to bed, floor by floor, and carry on while the page is closed. TypeScript and Vite, one canvas for the fight, ordinary HTML for the rest, all art is SVG text, no game library.

## Rules for this project
- No ads, purchases, notifications, streaks or anything that asks the player to come back. No network calls apart from `../shared/` (sign-in, reports, updates).
- Monsters come from folklore and general fantasy only. No name, creature, class wording or logo that belongs to a rulebook or another game.
- Nobody is hurt: monsters flop over, wander off for a snack or go up in fluff, and some become friends.
- Real cats: Toby, Cassian, Chego (he), Midna, Lene, Triscuit (she). Fern, Waffles, Pudding, Soba, Mochi and Pickle are made up.
- Ask before committing or publishing.

## Where things are
- `src/data.ts`: cats, things to wear, good company, what opens when, side doors. `src/foes.ts`: 33 monsters. `src/areas.ts`: 8 areas of 12 floors and the story. `src/dreams.ts`: the Dream tree, what a nap is worth, odd dreams.
- `src/sim.ts`: the rules, with no drawing. `step(g)` is a tenth of a second. `away(g, seconds)` plays 20-minute blocks and counts repeats, within 1% of stepping (tested).
- `src/store.ts`: saves. `since()` is the only place where time comes in: at most 24 hours, and a clock set back or forward earns nothing twice.
- `src/draw.ts` with `src/layout.ts` (who stands where, tested): the fight. `src/main.ts`: pages, windows, time, taps. `src/paint.ts` redraws HTML in place, so a button under a finger stays the same button. Drawings go in as `pic('foe:goblin')`.
- `src/art-monsters.ts`, `src/art-world.ts` (rooms, things, icons). The cats are drawn by `../paws-and-parapets/src/art-heroes.ts`: a change there shows up here.
- `src/merge.ts`: two devices. The run comes from whichever got further, finds and friends from both.

## How play works
- Up to five cats in two rows. A lost fight means a nap, one floor up, and another go after twenty rooms.
- A proper nap (from floor 24) starts floors, kibble and levels again, and brings Dreams. Everything else stays.
- Away counts for 60%, up to 100% with Dreams. Hidden, the page does nothing and catches up on return.
- Everything new is told once, through `news()`. Labels in `save.seen` must be on the list in `src/store.ts`, or reading a save drops them.

## Checking
- `npm test`, `npm run build`, `npm run dev` (port 5196). `npm run pace` plays the whole game three ways in seconds: run it before and after any change in numbers. `node scripts/later.ts 60` does the same past the ending. `npm run pictures` redraws the link preview and icon (Mac only).
- `/sheet.html?part=foes` (or `cats`, `things`, `rooms`) shows every drawing. In development `window.qa`: `qa.at(60)` (that floor, with all that goes with it), `qa.tab('map')`, `qa.away(9)`, `qa.foes('goblin', 'ghost')`, `qa.menu()`.
- Dec 25 2026, Safari's engine: page peak 234 MB while tapping at floor 70, processor under 12%.
