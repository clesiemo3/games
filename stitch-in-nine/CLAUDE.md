# A Stitch in Nine (folder: stitch-in-nine)
Picture logic (nonograms) as cross stitch: nine samplers, 150 hand-drawn pictures of our pets, heroes and monsters, and a daily square. TypeScript and Vite, 2D canvas, no game library.

## Rules for this project
- No ads, purchases, tracking, timers or streaks. Mistakes are never punished; Check and Show me are free.
- Reasoning is always enough and no square is ever given. `npm test` proves it for every picture.
- Picture ids are in saves: never rename one. New pictures may be added to a sampler (numbers shift, saves do not mind). Achievements count to the numbers of the first 136 (`FIRST` and `WALL` in `src/feats.ts`), so nobody loses one; a test holds the first list. `src/daily.ts` must keep giving the same square for a date; a test guards it, with whole numbers only.
- Real pets: see `../cast/STYLE.md`. Ask before committing or publishing.

## Where things are
- `src/logic.ts` rules and the solver. `src/pictures.ts` the art: a capital is a stitch of the puzzle, a small letter is coloured in at the end, a dot is cloth. `src/tuned.ts` is written by `npm run measure`: order by difficulty and squares swapped between the two kinds so that no guess is needed (the finished picture stays the same).
- `src/book.ts` puts these together. `src/board.ts` the picture being stitched (fingers, zoom, magnifier, needle), `src/draw.ts` stitches and samplers, `src/main.ts` screens, `src/words.ts` lesson and texts, `src/sound.ts`, `src/store.ts`, `src/merge.ts`, `src/feats.ts`.

## Difficulty
- `person` in `src/logic.ts` plays a picture as people do, always taking the plainest line: for each step, how many lines are looked at before one gives something, times how much thinking it takes (finished or just fits, overlap, more). The sum is the difficulty.
- Samplers five to nine climb by it, inside each and from one to the next (a test guards this). 480 and up is marked Tough: only in "Further down". The first four samplers keep their older order, by rounds and size.
- To change how hard a picture is, change capitals and small letters: the finished picture stays the same. Outlines with small-letter insides are harder than solid patches, and lopsided is harder than symmetrical. At most 5 numbers in a row at 15 wide.
- Squares under 20 px open closer by themselves until the player has once asked for the whole cloth.

## Checking
- After changing a picture: `npm run measure -- <folder>` measures all and draws a sheet per sampler there. Look at it: a picture nobody can name without its title is redrawn. At most 6 numbers in a row.
- `npm test`, `npm run build`, `npm run dev` (port 5303), `npm run pictures` for preview and icon.
- `window.qa` in development: `qa.play('midna')`, `qa.fill(3)` (all but three), `qa.unlock(40)`, `qa.sampler('cats')`, `qa.board()`, `qa.reset()`.
- Clocks: a frame's time can be older than `performance.now()` in a finger event. `won` below 0 means unfinished, so it is never allowed below 0 again (`test/board.test.ts`). A second finger is a pinch only once the fingers move; before that it is a quick second stitch.
