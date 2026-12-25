# As Advertised (folder `as-advertised`)
The game those phone ads promise: slide a squad of tin soldiers left and right, they fire by themselves, pick the better gate, choose between the crate and the horde. TypeScript, Vite and three.js; every toy is built from simple solids in code.

## Rules for this project
- No ads, purchases, tracking or network calls, apart from the optional sign-in, a problem report the player sends, and a look at `version.json` when they check for updates or open the report form (`../shared/`). Coins come only from playing. The jokes are about ads in general: never name or copy a real game or ad.
- Toys only: no blood, no realistic people, no real armies.
- Ask before publishing or committing.

## Where things are
- `src/data.ts`: weapons, enemies, bosses, upgrades. `src/stages.ts`: the 16 stages as strings of beats (the key is at the top), and the endless road. `src/sim.ts`: the rules, flat numbers at 60 steps a second, no drawing.
- `src/view.ts`: draws the rules with instanced meshes. `src/models.ts`: all shapes. `src/places.ts`: light, road and ground. `src/glyphs.ts`: numbers in the scene.
- `src/main.ts`: screens, fingers, sounds and sparks for what happened. `src/store.ts`: saves. `src/sound.ts`: made-up sounds.
- "Report a problem" and "Check for updates" (`reports` and `updates` in `src/main.ts`, code in `../shared/`) are in "Your progress" and the pause window, which opens again afterwards. `reports.note` writes down the stage with both random seeds, gates, bosses and the result. A run is not saved, so updating ends it. `test/stranger.test.ts` puts code in every part of a save, since a save can come from somebody else: a new part must be checked when read.
- `src/qa.ts` (dev only): `qa.jump(stage from 0, seconds, squad)`, `qa.boss(stage, seconds, squad)`, `qa.win()`, `qa.lose()`, `qa.rich()`, `await qa.stress()` for frame times.

## How play works
- Enemies closer than 11 units come for the squad, so ignoring a horde always costs soldiers. A crate that reaches the squad costs 2 plus 18%.
- One rule for gates: the middle of the squad (under its number) must pass between the posts. The gate you are lined up with lights up. Past stage 2 no gate may be plainly better: a bigger prize is narrower, guarded, sinking, sliding or a trade (a test guards this).
- Bubbles give short powers (double fire, shield, freeze, coin rush: seconds in `POWERS`). Weapons, stars and gate bonuses last for the run.
- Empty road speeds up, and a stage ends about half a second after the last thing on it (a test guards this).
- All steering goes through `src/steer.ts`: the squad never moves further than the hand did. Never set it from an absolute mouse position; that threw the squad to the middle after keys or a pause.
- Changing the canvas size wipes it, so do it before drawing a frame, never after.
- Shooting a gate counts per volley, not per soldier, so its number rises at a readable speed.
- After two losses in a row on a stage, the next tries start with 2, 4, then 6 spare soldiers.

## Checking
- `npm test`, then `npm run build`. `npm run dev` serves it on port 5193. `npm run balance` prints win rates for every stage and kind of player (the `human` one is the target: about 90% early, 55 to 65% at the end): run it after any change to `data.ts`, `stages.ts` or `sim.ts`.
- `npm run pictures` (dev server running) retakes `public/preview.png` and `public/icon.png` from the game.
- Fingers move the squad by how far they travel; a mouse is simply followed.
