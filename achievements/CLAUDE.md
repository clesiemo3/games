# Achievements (`/games/achievements/`, port 5198)
One score across every public game. It reads each game's save from localStorage (and, signed in, from the account) and works out what is earned with each game's own `FEATS` (`shared/feats.ts`).

- `src/games.ts`: the list of games. A new game: add its `FEATS` here (and to `GAMES` in save-sync, or signed-in players see only this device).
- `src/tally.ts`: all the sums, no page. `src/cloud.ts`: reading the account. `src/main.ts`: the page.
- Never write to a save or `saves:*`. The only thing written is `feats:scores`.
- Saves are untrusted: text goes in with `textContent`, and damaged saves must not throw.
- Title thresholds in `TITLES` are fixed points, so a new game never takes a title away.
- `npm run pictures` redraws the preview and icon (Mac only).
- Other games' pictures and saves are not on the dev server: to check for real, build the games into one folder laid out like the site and serve that.
