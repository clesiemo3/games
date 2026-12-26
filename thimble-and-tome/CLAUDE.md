# Thimble & Tome (folder: thimble-and-tome)
A cosy merge-2 game for friends: merge sewing, cross stitch and book things, help visitors, mend an old library. TypeScript and Vite, no game library, all art is SVG text. The name was changed because "Stitch & Story" is a craft kit company.

## Rules for this project
- No ads, purchases, energy, timers, tracking or pressure to come back. The challenge is board space only.
- It shares only the general merge rules with other games. Names, art, words, sounds and layout are our own. `RESEARCH.md` says what was kept and dropped.
- Lene is a real cat's name and look, already public in Catnap Quilt.
- Ask before publishing or committing.

## Where things are
- `src/items.ts`: chains, names, what each tool drops. `src/story.ts`: chapters 1 to 5, prices, everyday lines. `src/story2.ts`: chapters 6 to 11, the Lamp House. `src/rules.ts`: all rules, pure and repeatable from the seed kept in the save.
- `src/art.ts` items, `src/people.ts` faces and the cat, `src/house.ts` the library and `src/lamphouse.ts` the second house (a before and after drawing per repair), `src/motifs.ts` pictures of the endless sampler.
- `src/main.ts`: screens and touch. `src/store.ts`: saves, with a spare copy. `src/feats.ts`: achievements. `test/player.ts`: the pretend players. `test/old-saves.json`: games finished when there were 5 chapters.
- "Report a problem" and "Check for updates" (`reports` and `updates` in `src/main.ts`, code in `../shared/`) are in the menu. `reports.note` writes down every move, delivery, repair and undo. `test/stranger.test.ts` puts code in every part of a save, since a save can come from somebody else: a new part must be checked when read.

## How play works
- 7 by 7 board. A dust sheet lifts when something merges directly beside it; the thing under it is then in tissue until a match is dropped on it.
- Tools (basket, cart, floss box, sewing machine, typewriter) never run out. They favour chains someone is still waiting for.
- Nobody can get stuck: anything but the last tool of its kind can be put back, and Undo goes back 12 moves (not past a repair).
- Repairs of a chapter cost about 85% of what its requests pay, so one hard request can wait. The last repair of a chapter comes last because it tells the big news. One story request per person at a time, so nobody gets ahead of their own news.
- The second part, one new rule per chapter: tools may stand on the shelf (`rail`); seeds and seedlings grow beside a merge; the press makes a bound book from cloth and pages, one step below the plainer; the last shelf place becomes a drawer for three (`under`, places 200 and 201); big orders with a choice of thank-you (`pick`); golden needles lift anything a step.
- A request with `until` leaves when its news is old and becomes an everyday wish. In `story2.ts` that is "!" (own chapter only) and "?" (until everybody owns up).
- A save without `state.old` that has finished part one crosses to part two once (`cross` in rules.ts). `old` also keeps earlier sampler pictures as they were.
- After the ending, every request adds a third of a picture to the long sampler.

## Checking
- `npm test` (about 45 seconds: whole stories from many seeds), then `npm run build`. `npm run dev` serves port 5191. `npm run pictures` redraws the link preview and icon.
- Dev builds have `qa` in the console: `qa.chapter(3)`, `qa.finish()`, `qa.steps(50)`, `qa.rich()`, `qa.house(2)`, `qa.state()`.
- Item and request changes are safe for old saves as long as ids and chain names stay; `repair` in `src/rules.ts` mends the rest. New requests go at the end of a chapter only before release, because saves remember request numbers. New chapters go at the end; a new sampler motif changes later pictures unless `pictureOf` is told.
