# Window Seat: where it stands and what is next
Written December 26, 2026. Published December 26, 2026.

80 numbered windows in 16 rooms with one step of undo, a daily window, an endless day by the hour, 24 achievements (500 points), and a lesson in four steps, made after Jimmy misread the sun tiles.
## Numbers
The long day: share of 1,200 simulated players who get past each hour, in % (`npm run balance -- 1200`).

| Hour | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | ends in the middle at |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| casual | 96 | 90 | 77 | 56 | 35 | 17 | 6 | 2 | 1 | 0 | 0 | 0 | 0 | 0 | hour 5, 157 cats |
| middling | 100 | 100 | 98 | 95 | 89 | 76 | 62 | 45 | 29 | 14 | 5 | 1 | 1 | 0 | hour 8, 238 cats |
| careful | 100 | 100 | 100 | 99 | 98 | 95 | 90 | 84 | 74 | 60 | 40 | 26 | 14 | 7 | hour 11, 266 cats |

New by hour: longer cats from 3, plants 3, books 5, curtain 6, static 8, deep sleep 10. Measured again on December 26 after a rule bug (a full bottom row never cleared without a curtain): the curve hardly moved, the windows were chosen anew.

Windows 1 to 40, share won in % on 200 fresh tries each, by five:

| Windows | 1-5 | 6-10 | 11-15 | 16-20 | 21-25 | 26-30 | 31-35 | 36-40 |
|---|---|---|---|---|---|---|---|---|
| middling | 99 | 89 | 88 | 81 | 80 | 62 | 61 | 53 |
| careful | 99 | 96 | 100 | 89 | 93 | 84 | 84 | 75 |

Windows 41 to 80, 300 fresh tries each:

| Windows | 41-45 | 46-50 | 51-55 | 56-60 | 61-65 | 66-70 | 71-75 | 76-80 |
|---|---|---|---|---|---|---|---|---|
| new | wood in the window | odd shapes | cats with a bowl | light that moves | a guest list | light and shapes | list and shapes | together |
| middling | 56 | 54 | 51 | 47 | 42 | 34 | 27 | 33 |
| careful | 79 | 79 | 91 | 87 | 91 | 77 | 79 | 81 |

What stayed, and why (`npm run tune` asks this of every window with wood or moving light, except 41 and 46, which only introduce the shapes): a careful player who overlooks it wins at least 12 in 100 less often. The guest list matters mostly as a limit; looking ahead at it clearly pays in a few windows (65, 74, 75, 80 when last measured), little in the others (72 even came out lower, over only 30 tries). The bowls are a new goal, not a new rule.

Dropped: a cat who must lie beside another (no effect: 96 and 95 won with or without, snug players do it anyway); light that moves only sideways (hardly any effect, its row stays the same, so it goes slantwise); a patch to warm twice (not built: it would be books again); two lines at once with a guest list (never winnable for the simulated players). 100 windows would need another new thing.

Single windows wobble around that line: the first ones with something new are a little easier, and 35 (two lines at once) looks harder than it is. Daily windows: 94% won. None of these players plans three cats ahead, so a thoughtful person will get further.
## Left to do
- Ask somebody new to play: do they understand rows, columns and sun without help?
- Try the dragging with a real thumb: how high the cat floats is the `46` in `lift` (`src/main.ts`), how far it snaps is `0.68`.
- Listen to the sounds. Windows that ask for two lines at once have star marks set by hand (`scripts/tune.ts`): the simulated players never save up for them.
- Play it on a real Galaxy or Pixel, and on a friend's iPhone. It was not opened in the iOS Simulator.
## Start a fresh session
Open it on this folder and point it at this file and `CLAUDE.md`. A push to `main` publishes, so ask first.
