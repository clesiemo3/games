# Cast and style guide
A tool for this Mac, not a published page (no `package.json`, so `scripts/build.sh` skips it). Run from the games folder:

    node public/cast/serve.mjs              # then open http://localhost:5199/
    node --test public/cast/cast.test.ts

- Add someone with the form. Public entries go to `characters.json` (this repo is public); private ones to `cast-private.json` beside the repo folder. The previous list is kept in `cast-backups/`, also beside the repo.
- "Where could they go?" ranks the openings in `places.json` and copies a request for Claude. When a game gains or loses an opening, edit that file.
- When a character joins a game, add the appearance to `characters.json`; a new kind of drawing gets a line in `draw.ts`.
- `STYLE.md` is what Claude reads before drawing or writing.
