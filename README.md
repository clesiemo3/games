# Games

Small browser games, published at [clesiemo3.com/games](https://clesiemo3.com/games/). Free, with no ads.

- [Catnap Quilt](https://clesiemo3.com/games/catnap-quilt/): a logic puzzle about sleepy cats, a patchwork quilt and some very determined dogs.
- [Paws & Parapets](https://clesiemo3.com/games/paws-and-parapets/): dress brave cats as wizards, knights and rogues, and guard a cardboard castle full of treats.
- [Thimble & Tome](https://clesiemo3.com/games/thimble-and-tome/): merge thread, buttons and books to mend an old library, and find out what its founders left behind.
- [Thrice Nice](https://clesiemo3.com/games/thrice-nice/): match three in a bakery, a night garden or a tide pool. Switch between them whenever you like.
- [Pocket Void](https://clesiemo3.com/games/pocket-void/): steer a small hole with a big appetite. Tip things in, grow, and mind the bombs.
- [As Advertised](https://clesiemo3.com/games/as-advertised/): the game from the phone ads, with toy soldiers, gates and robots.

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
4. Add it to `home/index.html` and to the list above. Its card there shows the game's own `preview.png`, so there is nothing to copy. Then add one or two of its characters to the collage in `scripts/cast.ts` and run `node scripts/previews.mjs`.
5. Add it to the Games list on the [clesiemo3.com](https://clesiemo3.com/) home page, which is `index.html` in the `clesiemo3.github.io` repo.

`shared/` is not a game: it is the optional sign-in that lets progress follow a player between devices, for any game that uses it, and the "Report a problem" form (`reports.ts`, hidden until its `LIVE` is true).

A game's version is the day and commit that last changed it or `shared/`. Nobody needs to raise a number: `scripts/build.sh` works it out, and writes `version.json` beside the game so that an old copy can tell (`shared/updates.ts`).

After a notable update to a game, refresh the same places: its line in `home/index.html` (what's new, and "Updated in <month>"), its description on the home page if that changed, and its preview picture if the look changed.
