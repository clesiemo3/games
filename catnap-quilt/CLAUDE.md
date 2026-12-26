# Catnap Quilt
An original cat logic puzzle for friends: one cat per row, column and patch, and cats never touch. TypeScript and Vite, no game library, all art is SVG text.

## Rules for this project
- No ads, purchases, tracking or monetizing of any kind.
- It shares only the general puzzle rules with other games. Name, cats, look, words, sounds and quilts are our own: never copy those from another game.
- Midna, Lene, Toby, Cassian, Chego and Triscuit are real cats, drawn from photos. The villains Winston (Scottish terrier), Umbreon and Buster (black labs) are real dogs; Umbreon is always a plain lab, never the game character of that name. Keep the photos out of the project.
- Ask before publishing anywhere public or committing.

## Where things are
- `src/puzzle.ts`: makes quilts, checks for one answer, finds hints. A code always rebuilds the same quilt, so once codes are shared, changes to generation break them (a test guards this).
- `src/art.ts`: cats (`COATS`, the first six are the real ones and appear in every quilt), fabrics, the board. Tongues: never on the first screen, random on found cats (`tongueOut`), always for Midna and Chego in the album.
- `src/main.ts`: screens, touch, hints, sharing. `src/store.ts`: saves on this device. Optional sign-in is `../shared/` (`saves` in `src/main.ts`): a new part of the save needs a rule in `../shared/merges.ts`. "Report a problem" is `reports` in `src/main.ts`, in Settings and in "How to play"; "Check for updates" is `updates`, beside it. Use `reports.note` for anything new worth knowing when a bug is reported. `src/sound.ts`: sounds, `src/lullaby*.ts`: generated music. `src/album*`, `src/calendar*`: those windows.
- The Quilt Trail: `src/trail-data.ts` (80 codes, words, twists, as plain data), `src/trail.ts` (twists and the solver that measures them), `src/trail-view.ts` (the screen). Finished codes are kept in the save's `trail`, since only 200 games are kept. Published trail codes never change (a test guards this); `scripts/choose-trail.ts` overwrites the list, so it is for drafting only.
- Twists lie on top of a quilt and never touch generation: a cat already asleep, or two patches under a blanket until a cat is beside it. They go with the code, so a shared trail code has them too. `seen` in `src/trail.ts` is what the player can know: hints, refusals and auto crosses use it.
- Achievements: `src/feats.ts`.
- Dog quilts are codes E to H: no cat on a dog's square or directly beside it (corners are fine).

## How play works
- Three fish treats per quilt. A cat only goes on a square of the answer; a wrong try costs a treat and leaves a red mark. Undo never returns a treat.
- Crosses are the player's notes: never marked wrong, never filled in for them unless they turn that on in Settings. The Crosses / Cats switch decides what a single tap does; a quick double tap (`QUICK` in `src/main.ts`) always tries a cat, and a slower second tap only removes the cross; dragging always paints or rubs out crosses.

## Checking
- `npm test`, then `npm run build`. `npm run dev` serves it on port 5190.
- `npm run single` makes `dist/catnap-quilt.html`, the whole game in one file.
- Memory in Safari's engine on Dec 25 2026: page peak under 120 MB across the trail and its largest quilts; 362 MB while opening 40 large quilts in a burst, settling to 84 MB.

## Live page
- https://clesiemo3.com/games/catnap-quilt/. Pushing to `main` publishes it (see the README one folder up). Ask before pushing.
- Cloudflare adds a visitor counter to the live page, so never claim "no tracking" there.
- Friends now have codes: do not change quilt generation in `src/puzzle.ts`, or shared codes and past daily quilts change.
