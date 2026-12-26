# Pillow Fort (folder: pillow-fort)
An original launcher game: cats are flung from a scarf at the dogs' forts. Rooms of ten levels. TypeScript and Vite, 2D canvas, all art is SVG text, physics of its own, no game library.

## Rules for this project
- Nobody is ever hurt. Only things break; a dog gives up with a biscuit, and armour is hit, never the dog. Animals take no damage.
- He: Toby, Cassian, Chego, Winston, Buster. She: Midna, Umbreon.
- A level's `id` never changes, and neither does `FIRST_ORDER`: saves depend on both. The order and the names may change.
- No ads, purchases or tracking. The network is only for the optional sign-in, a report the player sends, and a look at `version.json`.
- The storage key is `pillow-fort`.

## Where things are
- `src/physics.ts`: 120 steps a second. Everything is rounded in every step so that a shot is the same on every phone: keep it so.
- `src/game.ts`: the rules, with no drawing. What happened is left in `g.events` for `main.ts`. `barrier` says what stands before a dog; the extra cat and the simulated player use it.
- `src/levels.ts`: pieces, toughness, cats, armour, levels. A fort is a line such as `2*crate@414 winston@460 shelf@460^124`: count, thing, place, height for what hangs. `vac: [from, to, steps]` is the vacuum's round, and the fort puts `vac@from`.
- `src/main.ts`: screen, aiming, text box, windows. `src/view.ts`: a phone held upright shows the stage a quarter turned; `#touch` in the address shows that on a laptop. `src/idle.ts`: the hint that opens by itself. `src/store.ts`: reading saves, also the older ones by number.
- `src/feats.ts`: achievements, 500 points, most of them read from the save. `src/deeds.ts` hears the game's events for the special ones. `src/merge.ts` joins two saves for the optional sign-in: every part is a set or a best, so joining again changes nothing.
- "Your progress" (from the list of levels) holds achievements, sign-in, "Report a problem" and "Check for updates", all from `../shared`. Their own windows and messages lie outside the stage: the last lines of `style.css` turn them, and `apart()` in `main.ts` stops time under them. The report form turns upright once somebody types, because the phone's keyboard is upright.
- That report window opens above "Your progress", which stays open: closing it first would step back in the history and close the report too.
- Pictures and pieces shared with Good Fetch come from `../good-fetch/src`.

## How play works
- Each cat is good against one stuff (Toby wood, Chego cardboard, Midna paper, Cassian soft). `HEAVY` things (crate, parcel, atlas, duvet) and armour give way to one good knock of the right cat, and take about ten from another.
- From the kitchen on each dog sits behind a heavy door under a shelf, so nobody just flies over it. What makes a level: the door and the armour need different cats, and there are few to spare.
- One dog is worth more than all a level can break, so a win always beats a loss. Stars come from `npm run stars`.
- The vacuum runs on steps counted in `g.clock`, so the same shot at the same moment repeats. `wait` moves time on while the player aims; the screen does not call it while there is something to read.

## Checking
- `npm test`, `npm run build`, then `../../tools/phone-check "http://localhost:<port>/#touch"`.
- After any change to physics, pieces or levels: `npm run balance` (random, right cat, wrong cat), `npm run stars` (write its marks into `levels.ts`), `npm run variety` (near copies). Each takes one to two minutes, six at a time.
- In the page, with the development server only: `qa.start(20)`, `qa.launch(-74, 4)` (two numbers), `qa.trick()`, `qa.teach(0)`, `qa.list()`, `qa.progress()`, `qa.deed('two')`.
- `npm run pictures` redraws the link preview and the icon (Mac only).
