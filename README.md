# Games

Small browser games, published at [clesiemo3.com/games](https://clesiemo3.com/games/). Free, with no ads.

- [Catnap Quilt](https://clesiemo3.com/games/catnap-quilt/): a logic puzzle about sleepy cats, a patchwork quilt and some very determined dogs.

## How it works

Each folder with a `package.json` is one game. `home/index.html` is the page that lists them.

Pushing to `main` runs `scripts/build.sh`, which tests and builds every game into `_site/<folder>/`, then publishes `_site/` to GitHub Pages. If a test or build fails, nothing is published and the live site stays as it is.

## Adding a game

1. Make a folder whose name is its address: `my-game` becomes `/games/my-game/`.
2. Give it `test` and `build` scripts in `package.json`, a committed `package-lock.json`, relative asset paths (`base: "./"` in Vite) and output in `dist/`.
3. Give it a link preview, so a texted link shows a picture: `public/preview.png` (1200 by 630), `public/icon.png` (512 by 512) and the `og:` tags, as in `catnap-quilt/index.html`. Draw them from the game's own art by adding it to `scripts/previews.mjs`. The build stops if any of this is missing.
4. Add it to `home/index.html` and to the list above.
5. Add it to the Games list on the [clesiemo3.com](https://clesiemo3.com/) home page, which is `index.html` in the `clesiemo3.github.io` repo.

`shared/` is not a game: it is the optional sign-in that lets progress follow a player between devices, for any game that uses it.

After a notable update to a game, refresh the same places: its line in `home/index.html` (what's new, and "Updated in <month>"), its description on the home page if that changed, and its preview picture if the look changed.
