# Off the Couch (folder: off-the-couch)
An original parking jam with cats: a tapped cat walks the way it points, off a crowded couch, to a cushion; three alike go to dinner. TypeScript and Vite, SVG, no game library. Made December 2026.

## Rules for this project
- No ads, purchases, tracking, timers or streaks. No network calls apart from the optional sign-in, a problem report the player sends, and `version.json` (`../shared/`).
- She: Midna, Lene, Triscuit, Umbreon. He: Toby, Cassian, Winston, Buster. First names only, nobody gets hurt.
- Undo and hints are always free; only the star minds. Never a dead end without Undo.
- **Never change `src/couches.ts` or the maker once published**: numbers, endless couches and days must keep their couch. Two fingerprints in `test/rules.test.ts` guard this. Couches are whole numbers, and the maker uses no sines or powers, so every computer makes the same ones.
- Ask before committing or publishing.

## Where things are
- `src/logic.ts`: the rules. `route` (the way out), `leave` (one move), `solve` (a real search, also the hint), `ease` (how often a sensible, short-sighted player empties it), `pack`/`unpack`.
- `src/make.ts`: makes couches, endless and daily. `src/couches.ts`: the 90 numbered ones, written by `npm run pick`.
- `src/art.ts` drawings, `src/words.ts` rooms and texts, `src/main.ts` screens and movement, `src/store.ts` save, `src/merge.ts` joins two saves, `src/feats.ts` achievements, `src/sound.ts`.

## How play works
- Edges: all open (1 to 15), gaps with mats (16), two doors (31), one door (35). With doors a cat that comes to the wall follows the stitched arrows to the nearest one; it never walks against them. A cat leaves only if its whole way is clear, else it bumps and comes back.
- Sleeper (46) wakes when somebody touching it leaves. Dog (61) gets up after `n` cats. Kitten (76) turns a quarter right whenever another cat leaves.
- Rules move on at once; the drawing follows (`walkers`), so quick taps are fine. Undo stops all movement.

## Checking
- `npm test` (3 s), `npm run build`, `npm run dev` (port 5301), `npm run exits` (difficulty by kind of edge), `npm run pictures` (preview and icon).
- `window.qa` in development: `qa.go(77)`, `qa.run(5)` plays the known way out, `qa.unlock(40)`, `qa.hint()`, `qa.ending()`, `qa.start({kind:'endless',hard:'hard',n:9})`.
