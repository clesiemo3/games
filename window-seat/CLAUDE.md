# Window Seat (folder: window-seat)
An original block-fitting game: stretched-out cats go into a sunny window of 8 by 8, and a full row or column gets every cat touching it up. Made December 2026. TypeScript and Vite, SVG and CSS, no game library.

## Rules for this project
- No ads, purchases, tracking or network calls, apart from the optional sign-in, a problem report the player sends, and a look at `version.json` (`../shared/`). No timers, no streaks.
- The cats are real. She: Midna, Lene, Triscuit. He: Toby, Cassian, Chego. Nobody is hurt; a full window is never a scolding.
- Each new hour is a bit harder than the last, by new things to think about rather than bad luck (Jimmy's wish). At least one cat dealt always fits.
- Ask before committing or publishing.

## Where things are
- `src/logic.ts`: the rules, no drawing. Whole numbers and a dice number kept in the game, so seed plus moves gives the same game everywhere: saves and undo use `replay`. `hourRules` is the difficulty of the long day.
- `src/windows.ts`: the 80 windows and the daily one. Windows 1 to 40 (`OLD`), the daily one and the long day have been played: they never change, and the test with `PRINT` guards them. `src/tuned.ts` (seed, star marks) is written by `npm run tune`: do not edit it by hand.
- `src/learn.ts`: the lesson, four fixed boards, before the first game (offered once to somebody who has played, and always under "How to play"). A wrong drop goes back to the tray and shows the way again.
- `src/board.ts` draws the window and its small movements, `src/art.ts` cats and things, `src/main.ts` screens and dragging. `src/words.ts` everything said; a new kind of thing needs a line in `NEWS` and a picture in `small`.
- `src/store.ts` saves, `src/merge.ts` joins two saves, `src/feats.ts` achievements, `src/sound.ts` sounds.

## How play works
- Only whole rows and columns of 8 count, never blocks. Sun is light on the square, not a thing: a cat lies in it, and a full line through it warms it. Jimmy first read the old sun tiles as obstacles, so light has no edge or shadow, things in the way have both, and nothing round is drawn in the sky.
- Gold ends on the frame and dashed squares: a line that needs one or two more. While a cat is held, the lines it would fill light up from end to end.
- Plant: one line. Books: two lines, or a row and column together. Curtain: a full column under it counts for nothing. Triscuit with static: not beside another cat when she is put down. Toby in deep sleep (z): two lines.
- From window 41 (`More` in logic.ts): wood is no seat and a line needs only its glass; light moves one square slantwise after each cat, arrow and faint glow show where to; a cat with a bowl must get up; a guest list is every cat there is, the next six shown above the tray. Only with a list may it happen that no cat dealt fits.
- After release, changing `someCat`, `deal`, `SHAPES`, `SPECS` or `tuned.ts` changes everybody's windows: the test with `PRINT` guards it. After any change to rules or windows, raise `RULES` in `src/store.ts`: half-played games are then dropped with a friendly line on the home screen, and stars and bests stay.

## Checking
- `npm test` (about 5 s), `npm run build`, `npm run dev` (port 5302; if Jimmy is playing there, `npx vite --port 5312`). `npm run balance -- 300` prints how far three simulated players get, hour by hour; `npm run tune` (about a minute; `-- 47 63` for only those) chooses windows 41 to 80. Simulated players must not share the rules' mistakes: `agree` in the tests works out full lines on its own. `npm run pictures` redraws preview and icon.
- `window.qa` in development: `qa.go(23)`, `qa.day(4)`, `qa.bot(30, 'careful')`, `qa.unlock(20)`, `qa.how()`, `qa.learn(3)`.
