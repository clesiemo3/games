# Pillow Fort: where it stands and what is next
Written December 26, 2026. Published December 26, 2026.

50 levels in five rooms: living room (any cat will do), kitchen (heavy doors, armour), bedroom (beds that bounce), attic (wind), hallway (a robot vacuum drives to and fro, so the moment of the shot matters). An ending card after level 50. First lessons, points and stars, a hint box that also opens by itself after 4 quiet seconds (one whole round later where the vacuum drives), sideways on phones.
## Numbers
`npm run balance` prints them: shots at random, the cat the hint box names, a cat it does not. Averages for the named cat against another: kitchen, bedroom and attic about 65 against 36%; hallway 72 against 48%, a smaller gap: 44, 49 and 50 are the weakest, with 9 to 15 points. The saucepan is the first level with armour and forgiving on purpose.
## Known
- Most forts from level 12 on were proposed by a script and picked by simulated play. Each was looked at in a picture, but few were played by a person.
- Saves of the first 40-level version are read by number. Best points from then stay, though the forts and star marks have changed.
- Cassian, puffed up between a bed and a heavy thing, slowly works himself out; the test for energy allows for that.
- `phone-check` upright says that "Achievements in every game", "Check for updates" or "Cancel" "goes off the side". On the turned stage down is sideways, so that is only what lies further down in a window that scrolls: every button was scrolled to and is in reach. With `chrome-check --size 780x360` there is no problem.
- In a window under 600 px wide the hint box is folded to a face; tap it to read.
## Left to do
- See-saws were tried and dropped: in over 40 forts the wrong cat did as well as the right one, on average. Any new room should pass that check before its levels are drawn.
- A finger scrolls the turned windows in Chrome (simulated touch). Never tried: a real sign-in, a report that is really sent, and the report form with a phone's keyboard open in the turned layout.
- Sounds need a listener. Not opened in the iOS Simulator, on a real iPhone or a real Galaxy yet.

## Start a fresh session
Open it on this folder and point it at this file and `CLAUDE.md`. Check with `npm test`, `npm run build`, then `../../tools/phone-check "http://localhost:<port>/#touch"`.
