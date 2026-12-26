// The 80 numbered windows, and the daily one. Which seed each uses, and its star marks, are in tuned.ts, written by `npm run tune`.
import { newDay, newWindow, type Game, type Goal, type More, type Rules } from './logic.ts';
import { TUNED } from './tuned.ts';
export const COUNT = 80, OLD = 40, PER = 5;
const at = (rows: string) => [...rows.replace(/\s/g, '')].flatMap((c, i) => (c === 'o' ? [i] : []));
/** Patches of light in a shape. */
export const SHAPES = [
  '........ ........ ........ ...oo... ...oo... ........ ........ ........', '........ .o....o. ........ ........ ........ ........ .o....o. ........', '........ ........ ..o..o.. ........ ........ ..o..o.. ........ ........',
  '........ ........ ...o.... ..o.o... ...o.... ........ ........ ........', '........ ........ ..o..o.. ........ .o....o. ..oooo.. ........ ........', 'o......o ........ ........ ...oo... ...oo... ........ ........ o......o',
  'o....... .o...... ..o..... ...o.... ....o... .....o.. ......o. .......o', '........ .oo..oo. o..oo..o o......o .o....o. ..o..o.. ...oo... ........',
  // From here on for the windows after 40; the daily window uses the first seven only.
  '........ ........ .o....o. ........ ........ .o....o. ........ ........', '........ ........ ...oo... ..o..o.. ..o..o.. ...oo... ........ ........', '........ ....o... ........ ........ ........ ........ ........ ........', '........ .o...... ........ ........ ........ ......o. ........ ........',
  '........ .o....o. ........ ........ ........ ...o.... ........ ........', '........ ..o..... .....o.. ........ ........ .o...... ....o... ........', '........ ........ .oo..oo. ........ ........ .oo..oo. ........ ........', '........ .o...... .o...... ........ ........ ......o. ......o. ........', '........ ........ ........ ..o..o.. ........ ...oo... ........ ........'].map(at);
/** What is no part of the window: a pillar in it, or the shape of its frame. */
export const WALLS = Object.fromEntries(Object.entries({
  pillar: '........ ........ ........ ...oo... ...oo... ........ ........ ........', posts: '........ .o....o. ........ ........ ........ ........ .o....o. ........', beam: '........ ........ ..oooo.. ........ ........ ........ ........ ........', door: '...o.... ...o.... ...o.... ...o.... ...o.... ...o.... ...o.... ...o....', slab: '........ ........ .o...... .o...... ......o. ......o. ........ ........',
  arch: 'oo....oo o......o ........ ........ ........ ........ ........ ........', round: 'oo....oo o......o ........ ........ ........ ........ o......o oo....oo', stairs: '....oooo .....ooo ......oo .......o ........ ........ ........ ........', cross: 'oo....oo oo....oo ........ ........ ........ ........ oo....oo oo....oo', keyhole: 'oo....oo oo....oo o......o oo....oo oo....oo o......o ........ ........' }).map(([k, v]) => [k, at(v)])) as Record<'pillar' | 'posts' | 'beam' | 'door' | 'slab' | 'arch' | 'round' | 'stairs' | 'cross' | 'keyhole', number[]>;
const SLANT = [[1, 1], [-1, -1], [-1, 1], [1, -1]];
const plain: Rules = { patches: 2, plants: 0, books: 0, curtain: false, static: 0, deep: 0, odd: 0 }, light: Goal = { what: 'light', n: 0 };
type Spec = { name: string; goal: Goal; rules: Rules; sun?: number; asleep?: number; more: More; shape: boolean };
const w = (name: string, goal: Goal | string, rules: Partial<Rules>, sun?: number, asleep = 0, more: Omit<More, 'walls'> & { walls?: keyof typeof WALLS } = {}): Spec => ({ name, goal: typeof goal === 'string' ? { what: goal.split(' ')[0] as Goal['what'], n: +goal.split(' ')[1] || 0 } : goal, rules: { ...plain, ...rules }, sun, asleep, more: { ...more, walls: more.walls && WALLS[more.walls] }, shape: ['arch', 'round', 'stairs', 'cross', 'keyhole'].includes(more.walls ?? '') });
/** Every five windows bring something new: awkward cats, plants, books, the curtain, static, deep sleep, and everything at once.
 * After 40: pillars, odd-shaped windows, cats to wake, light that moves, a fixed list of cats, then these together. Tried and dropped: see NEXT.md. */
export const SPECS: Spec[] = [
  w('Kitchen window', 'cats 4', {}), w('The bright spot', light, {}, 0), w('Four corners', light, {}, 1), w('Room for ten', 'cats 10', {}, undefined, 2), w('Two at a time', 'pairs 1', {}, undefined, 2),
  w('A long stretch', light, { odd: .45 }, 3), w('Landing', 'cats 14', { odd: .5 }, undefined, 3), w('Four panes', light, { odd: .55 }, 2, 3), w('Stairwell', light, { odd: .6 }, 5, 2), w('Double yawn', 'pairs 2', { odd: .3 }, undefined, 2),
  w('Catnip on the sill', 'tidy', { odd: .4, plants: 3 }), w('Bathroom window', light, { odd: .5, plants: 3 }, 1), w('The herb shelf', 'tidy', { odd: .55, plants: 5 }), w('Sunny side', light, { odd: .6, plants: 3 }, 5, 1), w('Greenhouse', 'tidy', { odd: .65, plants: 7 }),
  w('Reading corner', 'tidy', { odd: .5, books: 2 }), w('Two chapters', light, { odd: .6, books: 2 }, 4), w('The study', 'tidy', { odd: .6, books: 3, plants: 1 }), w('Overdue', 'cats 22', { odd: .7, books: 3 }, undefined, 2), w('Library steps', 'tidy', { odd: .65, books: 4, plants: 1 }),
  w('Half drawn', light, { odd: .75, curtain: true }, 5), w('Guest room', 'cats 22', { odd: .8, curtain: true }, undefined, 3), w('Curtain call', 'tidy', { odd: .65, curtain: true, plants: 5 }), w('A slant of light', light, { odd: .85, curtain: true }, 6), w('Laundry day', 'pairs 2', { odd: .6, curtain: true }, undefined, 1),
  w('Wool blanket', light, { odd: .45, static: .12 }, 4), w('Personal space', 'cats 24', { odd: .6, static: .14 }, undefined, 2), w('Do not touch', 'tidy', { odd: .65, static: .14, plants: 5 }), w('Sparks', light, { odd: .7, static: .15, books: 2 }, 5, 1), w('Dry winter air', 'cats 30', { odd: .75, static: .16, curtain: true }),
  w('Five more minutes', light, { odd: .9, deep: .28 }, 4), w('Sunday', 'cats 34', { odd: .9, deep: .3 }, undefined, 2), w('Snooze', 'tidy', { odd: .7, deep: .2, plants: 4, books: 1 }), w('Heart of the house', light, { odd: .8, deep: .2 }, 7), w('Late breakfast', 'pairs 2', { odd: .7, deep: .2, curtain: true }),
  w('Attic', light, { odd: .92, plants: 3, books: 2, deep: .1 }, 6), w('Everybody home', 'cats 34', { odd: .85, plants: 3, curtain: true, static: .1 }, undefined, 3), w('Spring cleaning', 'tidy', { odd: .85, plants: 5, books: 3, deep: .12 }), w('Winter sun', light, { odd: .85, books: 3, curtain: true, static: .08, deep: .1 }, 7), w('The best seat', light, { odd: .95, plants: 3, books: 2, curtain: true, static: .1, deep: .14 }, 7, 2),
  w('Round the pillar', 'cats 16', { odd: .75 }, undefined, 1, { walls: 'pillar' }), w('Four posts', light, { odd: .75 }, 9, 2, { walls: 'posts' }), w('Under the beam', 'tidy', { odd: .8, plants: 5 }, undefined, 2, { walls: 'beam' }), w('Double door', light, { odd: .9, static: .08 }, 8, 2, { walls: 'door' }), w('Holding up the house', 'cats 30', { odd: .9, books: 2, deep: .15 }, undefined, 3, { walls: 'slab' }),
  w('The arch', 'cats 18', { odd: .65 }, undefined, 2, { walls: 'arch' }), w('Porthole', light, { odd: .8, deep: .12 }, 9, 2, { walls: 'round' }), w('On the stairs', 'tidy', { odd: .85, plants: 3, books: 2 }, undefined, 2, { walls: 'stairs' }), w('Crossing', light, { odd: .95, static: .1 }, 2, 2, { walls: 'cross' }), w('The keyhole', 'cats 26', { odd: .8, plants: 2 }, undefined, 2, { walls: 'keyhole' }),
  w('Breakfast is ready', 'wake', { odd: .6 }, undefined, 4), w('Second breakfast', 'wake', { odd: .8, plants: 5 }, undefined, 5), w('Heavy sleepers', 'wake', { odd: .8 }, undefined, 4, { heavy: true }), w('Behind the curtain', 'wake', { odd: .9, curtain: true, books: 3 }, undefined, 6), w('Nobody moves', 'wake', { odd: .95, static: .15 }, undefined, 5, { walls: 'stairs' }),
  w('The light moves', light, { odd: .9 }, 11, 1, { walk: SLANT }), w('Clouds going by', light, { odd: 1, plants: 4 }, 12, 3, { walk: SLANT }), w('Four spots', light, { odd: 1.1, books: 3 }, 13, 3, { walk: SLANT }), w('Light on the curtain', light, { odd: 1.1, curtain: true, books: 2, plants: 2 }, 13, 3, { walk: SLANT }), w('Chasing it', light, { odd: 1.1, static: .15, deep: .2, plants: 2 }, 15, 2, { walk: SLANT }),
  w('The guest list', light, { odd: .5 }, 3, 1, { list: 18 }), w('By invitation', 'cats 14', { odd: .8 }, undefined, 2, { list: 18 }), w('No plus ones', 'tidy', { odd: .65, plants: 4 }, undefined, 1, { list: 16 }), w('Who sits where', 'wake', { odd: .75 }, undefined, 5, { list: 14 }), w('Seating plan', light, { odd: .7, books: 2 }, 15, 1, { list: 20 }),
  w('Round the corner', light, { odd: .95 }, 11, 1, { walk: SLANT, walls: 'pillar' }), w('Lighthouse', light, { odd: 1, plants: 2 }, 12, 2, { walk: SLANT, walls: 'round' }), w('Shadows on the stairs', light, { odd: 1, plants: 4, static: .12 }, 13, 2, { walk: SLANT, walls: 'stairs' }), w('Lantern', light, { odd: 1, deep: .2, plants: 3 }, 13, 2, { walk: SLANT, walls: 'keyhole' }), w('Hide and seek', light, { odd: 1.1, books: 3, static: .1 }, 13, 2, { walk: SLANT, walls: 'posts' }),
  w('Dinner for thirteen', 'cats 13', { odd: .8 }, undefined, 2, { list: 16, walls: 'round' }), w('Draw the curtain', light, { odd: .65, curtain: true }, 16, 1, { list: 18 }), w('Boots by the door', 'tidy', { odd: .7, plants: 3, books: 1 }, undefined, 2, { list: 18, walls: 'door' }), w('Toby was here first', 'wake', { odd: .7 }, undefined, 2, { list: 16, heavy: true }), w('A dry party', 'tidy', { odd: .7, static: .12, plants: 2, books: 2 }, undefined, 1, { list: 21, walls: 'beam' }),
  w('Last guests', light, { odd: .75 }, 11, 1, { walk: SLANT, list: 18 }), w('Old friends', 'wake', { odd: 1, deep: .25, books: 2 }, undefined, 6, { walls: 'round' }), w('Everything on the sill', 'tidy', { odd: .95, plants: 6, books: 3, static: .1 }, undefined, 1, { walls: 'slab' }), w('A long evening', 'cats 40', { odd: .95, curtain: true, static: .08, deep: .15 }, undefined, 2, { walls: 'pillar' }), w('The last light', light, { odd: .75, plants: 2 }, 11, 1, { walk: SLANT, list: 19, walls: 'round' }),
];
export const build = (n: number, seed = TUNED[n - 1]?.[0] ?? n): Game => { const s = SPECS[n - 1]; return newWindow(seed, s.rules, { ...s.goal }, s.sun === undefined ? [] : SHAPES[s.sun], s.asleep, s.more); };
/** Three stars for at most this many cats, two for at most that many. */
export const marks = (n: number): [number, number] => [TUNED[n - 1][1], TUNED[n - 1][2]];

/** The hour each group of five has outside, from window 41 on. The first 40 all have a fine morning. */
export const skyOf = (n: number) => (n <= OLD ? 3 : [5, 7, 1, 9, 8, 10, 11, 13][Math.floor((n - OLD - 1) / PER)]);

/** The daily window goes by its date: everybody gets the same one. */
export const DAY_MARKS: [number, number] = [14, 25];
export function daily(date: string): Game {
  let h = 2166136261; for (const c of `window ${date}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const kind = h % 6, more: Partial<Rules>[] = [{ plants: 3 }, { books: 2 }, { curtain: true }, { static: .12 }, { deep: .18 }, { plants: 2, curtain: true }], shape = Math.floor(h / 6) % 7;
  return newWindow(h, { ...plain, odd: .55, ...more[kind] }, { ...light }, SHAPES[shape], 1);
}
export { newDay };
