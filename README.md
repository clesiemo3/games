# Games

Small browser games, published at [clesiemo3.com/games](https://clesiemo3.com/games/). Free, with no ads.

- [Catnap Quilt](https://clesiemo3.com/games/catnap-quilt/): a logic puzzle about sleepy cats, a patchwork quilt and some very determined dogs.

## How it works

Each folder with a `package.json` is one game. `home/index.html` is the page that lists them.

Pushing to `main` runs `scripts/build.sh`, which tests and builds every game into `_site/<folder>/`, then publishes `_site/` to GitHub Pages. If a test or build fails, nothing is published and the live site stays as it is.

## Adding a game

1. Make a folder whose name is its address: `my-game` becomes `/games/my-game/`.
2. Give it `test` and `build` scripts in `package.json`, a committed `package-lock.json`, relative asset paths (`base: "./"` in Vite) and output in `dist/`.
3. Add it to `home/index.html` and to the list above.
