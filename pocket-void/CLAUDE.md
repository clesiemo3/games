# Pocket Void
An original "steer a hole, swallow things, grow" game: 44 timed stages in 8 places (14 of them big maps to search), a stage for each date, 12 holes to earn and 19 achievements. TypeScript, Vite and three.js. All shapes, textures and sounds are made in code.

## Rules for this project
- No ads, purchases, coins, tracking or network calls, apart from the optional sign-in, a problem report the player sends, and a look at `version.json` when they check for updates or open the report form (`../shared/`). Holes are earned by playing, never bought.
- It shares only the general rules of its genre with other games. Name, things, places, words and sounds are our own.
- No personal details in files. Ask before publishing or committing.

## Where things are
- No drawing in these, so the tests can run them: `src/physics.ts` (tipping, falling, towers; fixed steps of 1/120 s), `src/game.ts` (size, targets, bombs, time, stars; `faults` checks a layout), `src/kinds.ts` (every thing, its true size and the hole size it needs), `src/layout.ts` (tools for arranging), `src/stages.ts` (stages 1 to 20, chapters and `daily`), `src/more.ts` (21 to 44), `src/zones.ts` (the parts big maps are put together from), `src/holes.ts` (how holes are earned, their twists), `src/bot.ts` (automatic player), `src/store.ts` (saves), `src/feats.ts` (achievements).
- Drawing: `src/view.ts`, `src/models.ts` (things), `src/themes.ts` (places), `src/holelook.ts` (holes), `src/gauge.ts` (rings of ticks on the ground), `src/smallmap.ts`. `src/main.ts` joins it all: screens, steering, loop. `src/sound.ts`: sounds.
- "Report a problem" and "Check for updates" (`reports` and `updates` in `src/main.ts`, code in `../shared/`) are in "Your progress" and the pause window, which opens again afterwards. `reports.note` writes down the stage or date, the hole, what happened to it and where. Updating starts the stage again. `test/stranger.test.ts` puts code in every part of a save, since a save can come from somebody else: a new part must be checked when read.
- `src/poster.ts` and `scripts/pictures.mjs` draw the link preview and icon (`npm run pictures` with the server running).

## How play works
- The hole stays in the middle of the screen and the ground moves (Jimmy's choice). Fingers steer with a see-through joystick (`#joy`), because pointing at the ground put the hand over the game. By default it floats: it appears where the thumb lands and trails a thumb that slides past its rim, because a fixed one was hard to find again without looking. The pause window can fix it at the bottom left, middle or right instead (`stick` in the save, kept per device); touches outside a fixed one do nothing. A mouse still points: hold to travel, click to go to that spot. Both are in `src/steer.ts`. The clock starts at the first move.
- A thing falls in only if the hole is its size or bigger. Smaller holes make it rock and show "Needs size 3". Crayons, spoons and skewers are longer than the hole and tip in from one end; after 1.8 s across the middle they give way anyway.
- Before the first move, a button under the cards changes the hole (`pick` in `src/main.ts`). It shows once two holes are earned, and choosing sets the same stage up again. A hole just won can also be put on from the finished window (`data-gift`); it counts from the next stage.
- A bomb costs 10 seconds and a moment of slowness, nothing else. Relaxed mode has no clock and no stars, but still opens stages and counts towards holes.
- A ring of ticks shows whatever would otherwise be a hidden count: bites towards the Lucky Horseshoe's 15th (exactly `run.bites`, the last three blink), how long a magnet still works, the first harmless bomb. Jimmy asked for the first: a new hole that counts something needs one too.
- Big maps (`search`): look for a few particular things. They sit where they belong, behind tall things, among lookalikes, or under covers (`COVERS`; those with something inside rustle). `most` caps the hole so it cannot just swallow everything, `dim` limits the view. The small map fills in as you go; after 30 s without a find an arrow points the way (`aid` in `game.ts`).
- Three stars: 35% of the time left. Two: 15%.

## Things to know
- A new kind needs a line in `kinds.ts` and a model of the same name; the model is stretched to the size in `kinds.ts`, so what you see is what the physics uses.
- Stages 1 to 20 and the stage of any date must never change: a test compares them. Add new kinds in `kinds.ts` after the existing ones, and leave the order of random draws in `layout.ts`, `random.ts` and `daily` alone.
- After changing any stage: `npm run balance` (add `-- 7 8` for some, `-- daily` for dates), then `npm test`. The automatic player must win each stage with a third of the time left, and also at 60% speed. On big maps it knows only what has been on screen, and must also win while overlooking 30% of it; set time limits by that.
- No bomb straight in front of a lock or a gap: a grown hole cannot get round it (stage 41 had one).
- `window.qa` in dev: `qa.go(7)`, `qa.auto()`, `qa.skip(20)`, `qa.all()`, `qa.speed()`, `qa.win()`, `qa.lose()`.
- If frames are slow the game lowers the drawing scale to 1.5, then 1.25, then drops shadows (`mind` in `view.ts`).
- `qa.at(x, z, size)` puts the hole somewhere, `qa.see()` fills in the small map.
- Memory in Safari's engine, Dec 2026: page peak 220 to 280 MB in normal play, 336 to 385 racing through all 44 stages again and again (it levels off), 380 to 435 in the stress test, which also loses the graphics on purpose. A laptop window peaks at 480. Making materials, shapes or many small arrays afresh for each stage once pushed it past 500: keep them (`mat`, `kept`, `spot`, one canvas for the small map, one list of points per kind). Ground pictures of the last two places only.
- On big maps only things near the hole are simulated and drawn (`live` in `physics.ts`, `cull` in `view.ts`).
