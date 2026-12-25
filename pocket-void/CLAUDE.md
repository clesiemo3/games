# Pocket Void
An original "steer a hole, swallow things, grow" game: 20 timed stages in 5 places, a stage for each date, and 10 holes to earn. TypeScript, Vite and three.js. All shapes, textures and sounds are made in code.

## Rules for this project
- No ads, purchases, coins, tracking or network calls, apart from the optional sign-in, a problem report the player sends, and a look at `version.json` when they check for updates or open the report form (`../shared/`). Holes are earned by playing, never bought.
- It shares only the general rules of its genre with other games. Name, things, places, words and sounds are our own.
- No personal details in files. Ask before publishing or committing.

## Where things are
- No drawing in these, so the tests can run them: `src/physics.ts` (tipping, falling, towers; fixed steps of 1/120 s), `src/game.ts` (size, targets, bombs, time, stars; `faults` checks a layout), `src/kinds.ts` (every thing, its true size and the hole size it needs), `src/layout.ts` (tools for arranging), `src/stages.ts` (the 20 stages and `daily`), `src/holes.ts` (how holes are earned, their twists), `src/bot.ts` (automatic player), `src/store.ts` (saves).
- Drawing: `src/view.ts`, `src/models.ts` (things), `src/themes.ts` (places), `src/holelook.ts` (holes). `src/main.ts` joins it all: screens, steering, loop. `src/sound.ts`: sounds.
- "Report a problem" and "Check for updates" (`reports` and `updates` in `src/main.ts`, code in `../shared/`) are in "Your progress" and the pause window, which opens again afterwards. `reports.note` writes down the stage or date, the hole, what happened to it and where. Updating starts the stage again. `test/stranger.test.ts` puts code in every part of a save, since a save can come from somebody else: a new part must be checked when read.
- `src/poster.ts` and `scripts/pictures.mjs` draw the link preview and icon (`npm run pictures` with the server running).

## How play works
- The hole stays in the middle of the screen and the ground moves (Jimmy's choice). Fingers steer with a see-through joystick (`#joy`), because pointing at the ground put the hand over the game. By default it floats: it appears where the thumb lands and trails a thumb that slides past its rim, because a fixed one was hard to find again without looking. The pause window can fix it at the bottom left, middle or right instead (`stick` in the save, kept per device); touches outside a fixed one do nothing. A mouse still points: hold to travel, click to go to that spot. Both are in `src/steer.ts`. The clock starts at the first move.
- A thing falls in only if the hole is its size or bigger. Smaller holes make it rock and show "Needs size 3". Crayons, spoons and skewers are longer than the hole and tip in from one end; after 1.8 s across the middle they give way anyway.
- Before the first move, a button under the cards changes the hole (`pick` in `src/main.ts`). It shows once two holes are earned, and choosing sets the same stage up again. A hole just won can also be put on from the finished window (`data-gift`); it counts from the next stage.
- A bomb costs 10 seconds and a moment of slowness, nothing else. Relaxed mode has no clock and no stars, but still opens stages and counts towards holes.
- Three stars: 35% of the time left. Two: 15%.

## Things to know
- A new kind needs a line in `kinds.ts` and a model of the same name; the model is stretched to the size in `kinds.ts`, so what you see is what the physics uses.
- Changing `kinds.ts`, `layout.ts`, `random.ts` or `daily` changes the stage of the day for everyone, past dates included.
- After changing any stage: `npm run balance` (add `-- 7 8` for some, `-- daily` for dates), then `npm test`. The automatic player must win each stage with a third of the time left, and also at 60% speed.
- `window.qa` in dev: `qa.go(7)`, `qa.auto()`, `qa.skip(20)`, `qa.all()`, `qa.speed()`, `qa.win()`, `qa.lose()`.
- If frames are slow the game lowers the drawing scale to 1.5, then 1.25, then drops shadows (`mind` in `view.ts`).
- Memory in Safari's engine, Dec 2026: page peak about 250 MB in normal play, 354 MB when racing through all 20 stages twice, settling at 225 MB. Making materials, shapes or many small arrays afresh for each stage once pushed it past 500: keep them (`mat`, `kept`, `spot`).
