# Good Fetch (folder: good-fetch)
An original aim-and-bounce game: a cat throws yarn, dark bulbs light up into a picture, a dog fetches the ball in a basket. Made as a Christmas present, December 2026. TypeScript and Vite, 2D canvas, all art is SVG text, no game library.

## Rules for this project
- No ads, purchases, tracking or network calls, apart from the optional sign-in, a problem report the player sends, and a look at `version.json` when they check for updates or open the report form (`../shared/`). No pressure to come back.
- Midna, Lene, Toby, Cassian, Chego and Triscuit are real cats; Winston (Scottish terrier), Umbreon and Buster (black labs) are real dogs. She: Midna, Lene, Umbreon, Triscuit. He: Buster, Winston, Toby, Cassian, Chego. Umbreon is always a plain lab, never the game character of that name.
- Nobody is ever hurt, and running out of balls is never a scolding. The note at the end (`FROM_ME` in `src/words.ts`) names nobody.
- Ask before committing or publishing.

## Where things are
- `src/sim.ts`: the rules, with no drawing. `step(g)` is 1/120 of a second; what happened is left in `g.events` for `src/draw.ts` and `src/sound.ts`. `peek` gives the dotted line. Sines are rounded, so a throw is the same on every phone.
- `src/pictures.ts`: 60 pictures as strokes and things. `src/levels.ts` lays the bulbs, and builds the daily picture and the endless string. `src/tuned.ts` (bulbs to light, balls, stars) is written by `npm run tune`: do not edit it by hand.
- `src/art.ts` pets and things, `src/scenes.ts` six places, `src/sprites.ts` turns SVG into small pictures. `src/draw.ts` paints what stands still once, and the rest on top. `src/thumb.ts`: level buttons.
- `src/main.ts`: screens, aiming, the loop. `src/store.ts` saves, `src/merge.ts` joins two saves, `src/feats.ts` achievements, `src/words.ts` everything said, `src/cats.ts` trick throws, `src/sound.ts` songs.

## How play works
- Gold ring: must be lit. A lit bulb stays solid until the throw ends, then steps back and lets balls pass. The basket, or 15 bulbs in one throw, gives a ball back. Two trick throws per picture.
- Never stuck: lit bulbs let a slow ball by, then everything does, and Triscuit's static wears off after 8 seconds (without that a ball once circled for ever). The longest of 2,400 test throws took 23 seconds, and long quiet ones run faster by themselves.
- Something new at levels 4, 6, 11, 16, 21, 26, 31, 36, 41, 46, 51 and 56, explained by `NEWS`. A new thing needs a card there and a picture in `small` (`src/main.ts`).
- After two misses the player may take two more balls or a longer line; after four, leave the picture dark and go on.

## Checking
- `npm test` (about 15 s), then `npm run build`. `npm run dev` serves it on port 5197. `npm run balance -- 12 40` prints how simulated players and every cat do; run it before and after any change to `sim.ts` or `pictures.ts`, and `npm run tune` when it moved. Pictures you change in `pictures.ts` change that level's look for everybody. `npm run pictures` redraws the preview and icon.
- `/sheet.html?part=pets` (or `scenes`) shows every drawing. `window.qa` in development: `qa.unlock(30)`, `qa.go(27)`, `qa.throw(0.3, true)`, `qa.win()`, `qa.lose()`, `qa.ending()`.
- Memory in Safari's engine on Dec 25 2026: page peak 121 MB, processor 6%.
