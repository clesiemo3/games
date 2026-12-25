# Thrice Nice
An original match-three for friends, with three looks to compare: Bakery Window, Night Garden, Tide Pool. TypeScript and Vite, no game library, one canvas, all art drawn in code.

## Rules for this project
- No ads, purchases, lives, waiting, tracking or pressure to come back. Helpers are only ever earned.
- It shares only the general rules of the genre. Name, pieces, special pieces, words, sounds and levels are our own: never copy those from another game.
- Pieces differ by shape as well as colour, in every theme.
- Ask before publishing anywhere public or committing.

## Where things are
- `src/rules.ts`: the whole game with no screen. An action changes the board at once and returns steps; `src/view.ts` acts the steps out and decides nothing. In dev it logs an error if the two ever differ.
- `src/levels.ts`: 30 levels as small text maps (letters explained above `newGame`), endless, the daily board. A date always gives the same daily board, so changes to `rules.ts` or `daily` change it for everyone.
- `src/themes/`: one file per theme, plain data and drawing functions. Add a theme: copy a file, change it, list it in `index.ts`. `src/art.ts` keeps each drawing once per size.
- `src/main.ts`: screens, touch, windows. `src/players.ts`: the automatic players; the hint in the game is the careful one's move.
- `src/store.ts`: saves on this device. `src/sound.ts`: made-up sounds, in the theme's voice. No music yet: Jimmy chooses it by ear.
- "Report a problem" and "Check for updates" (`reports` and `updates` in `src/main.ts`, code in `../shared/`) are in "How it works". `reports.note` writes down the level or endless seed and every swap. `test/stranger.test.ts` puts code in every part of a save, since a save can come from somebody else: a new part must be checked when read.
- `src/qa.ts`: dev only. `qa.unlock()`, `qa.level(12, 'tide')`, `qa.mode('daily')`, `qa.win()`, `qa.lose()`, `qa.auto()` (plays with pretend fingers), `qa.sheet('garden')` (every drawing).

## How play works
- Four in a line, an L or T, and five in a line make the three special pieces. Swapping two specials always works.
- A swipe made while pieces are falling is remembered and tried when they stop. A swap that does nothing costs nothing.
- Stars count the moves left. After two losses in a row a level offers extra moves; stars ignore the extra ones.

## Checking
- `npm test`, then `npm run build`. `npm run dev` serves it on port 5192.
- After changing a level or a rule: `node scripts/balance.ts 1000 --suggest` prints moves and star marks for `TUNED` in `levels.ts`, then `npm run balance` rewrites BALANCE.md from different starts.
- `npm run pictures` redraws the preview and icon while the dev server runs.
