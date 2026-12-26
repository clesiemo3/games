# Games

Small browser games, published at [clesiemo3.com/games](https://clesiemo3.com/games/). Free, with no ads.

- [Pillow Fort](https://clesiemo3.com/games/pillow-fort/): launch a flying cat at a pillow fort. The dogs inside only want a biscuit.
- [A Stitch in Nine](https://clesiemo3.com/games/stitch-in-nine/): follow the numbers, and a picture turns up in the cloth. 150 of them, and no guessing.
- [Window Seat](https://clesiemo3.com/games/window-seat/): fit stretched-out cats into a sunny window. Fill a row, and they all get up.
- [Off the Couch](https://clesiemo3.com/games/off-the-couch/): the couch is full of cats. Send them off three by three, in the right order.
- [Good Fetch](https://clesiemo3.com/games/good-fetch/): the lights are out. A cat throws a ball of yarn, a dog fetches it, and 60 pictures light up.
- [Catnaps & Catacombs](https://clesiemo3.com/games/catnaps-and-catacombs/): an idle game. Brave cats put a whole dungeon to bed, even while you nap.
- [Catnap Quilt](https://clesiemo3.com/games/catnap-quilt/): a logic puzzle about sleepy cats, a patchwork quilt and some very determined dogs. A trail of 80 quilts, and a daily one.
- [Paws & Parapets](https://clesiemo3.com/games/paws-and-parapets/): dress brave cats as wizards, knights and rogues, and guard a cardboard castle full of treats.
- [Thimble & Tome](https://clesiemo3.com/games/thimble-and-tome/): merge thread, buttons and books to mend an old library, and find out what its founders left behind.
- [Thrice Nice](https://clesiemo3.com/games/thrice-nice/): match three in a bakery, a night garden, a tide pool or a winter window. Switch between them whenever you like.
- [Pocket Void](https://clesiemo3.com/games/pocket-void/): steer a small hole with a big appetite. Tip things in, grow, and mind the bombs.
- [As Advertised](https://clesiemo3.com/games/as-advertised/): the game from the phone ads, with toy soldiers, gates and robots.

[Achievements](https://clesiemo3.com/games/achievements/) adds up one score across all of them.

## How it works

Each folder with a `package.json` is one game. `home/index.html` is the page that lists them.

Pushing to `main` runs `scripts/build.sh`, which tests and builds every game into `_site/<folder>/`, then publishes `_site/` to GitHub Pages. If a test or build fails, nothing is published and the live site stays as it is.

GitHub leaves out the slow tests, where simulated players go through whole games (`slow` in `scripts/slow.ts`). Those run on your own machine before each push to `main`, with everything else, and a failure stops the push. Switch that on once per clone:

    git config core.hooksPath scripts/hooks

`scripts/test-all.sh` runs the same tests at any time.

## Adding a game

1. Make a folder whose name is its address: `my-game` becomes `/games/my-game/`.
2. Give it `test` and `build` scripts in `package.json`, a committed `package-lock.json`, relative asset paths (`base: "./"` in Vite) and output in `dist/`.
3. Give it a link preview, so a texted link shows a picture: `public/preview.png` (1200 by 630), `public/icon.png` (512 by 512) and the `og:` tags, as in `catnap-quilt/index.html`. Draw them from the game's own art by adding it to `scripts/previews.mjs`. The build stops if any of this is missing. Its main menu also needs the "All games" link back to the games page (`class="all"` in any game).
4. Add it to `home/index.html` and to the list above. Its card there shows the game's own `preview.png`, so there is nothing to copy. New characters go in `cast/characters.json` too (`cast/README.md`). Then add one or two of its characters to the collage in `scripts/cast.ts` and run `node scripts/previews.mjs`.
5. Give it achievements worth 500 points: `src/feats.ts`, checked by `scripts/feats-check.ts`. Read the top of `shared/feats.ts`, then add the list to `achievements/src/games.ts`.
6. The save service only accepts games it knows: add the folder name to `GAMES` in the `save-sync` repo, and deploy that first.
7. Add it to the Games list on the [clesiemo3.com](https://clesiemo3.com/) home page, which is `index.html` in the `clesiemo3.github.io` repo.

`achievements/` is built like a game but is the page with the score. `cast/` is never published: it is the style guide and list of characters, for working on the games.

`shared/` is not a game either: it holds the achievements (`feats.ts`), the optional sign-in that lets progress follow a player between devices, for any game that uses it, and the "Report a problem" form (`reports.ts`).

A game's version is the day and commit that last changed it or `shared/`. Nobody needs to raise a number: `scripts/build.sh` works it out, and writes `version.json` beside the game so that an old copy can tell (`shared/updates.ts`).

After a notable update to a game, refresh the same places: its line in `home/index.html` (what's new, and "Updated in <month>"), its description on the home page if that changed, and its preview picture if the look changed.
