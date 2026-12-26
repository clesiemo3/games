// Achievements. Read by the page at /games/achievements/ too, so nothing here may touch the page or the store.
import type { FeatList } from '../../shared/feats.ts';
import { ORDER } from './tuned.ts';
const ids = (s: string) => ORDER[s].map(o => o[0]), all = Object.keys(ORDER).flatMap(ids), later = Object.keys(ORDER).slice(4).flatMap(ids);
// How many pictures each sampler had when people first played, 136 in all. More were added later, and nobody may lose an achievement over that: these numbers never grow.
const FIRST: Record<string, number> = { scraps: 16 }, first = (id: string) => FIRST[id] ?? 15, WALL = 136;
const got = (s: any, list: string[], least = 1) => list.filter(id => s.done[id] >= least).length;
const whole = (id: string, name: string, title: string, points: number) => ({ id: 'all-' + id, name, how: ids(id).length > first(id) ? `Finish ${first(id)} pictures of “${title}”.` : `Finish every picture of “${title}”.`, points, count: (s: any): [number, number] => [got(s, ids(id)), first(id)] });
const some = (id: string, name: string, n: number, points: number) => ({ id, name, how: n === 1 ? 'Finish your first picture.' : n === WALL ? `Finish ${WALL} pictures, as many as the wall had when it was first hung.` : `Finish ${n} pictures.`, points, count: (s: any): [number, number] => [got(s, all), n] });
export const FEATS: FeatList = {
  game: 'stitch-in-nine', title: 'A Stitch in Nine', key: 'stitch-in-nine-1', list: [
    some('first', 'Threaded', 1, 5), some('some', 'Quite a lot of thread', 25, 15), some('half', 'Halfway along the wall', 68, 25), some('every', 'A stitch in nine', WALL, 60),
    whole('scraps', 'Waste not', 'Scraps', 10), whole('cats', 'All six, sitting still', 'The cats', 20), whole('dogs', 'Good dogs', 'The dogs', 20), whole('house', 'Nothing to be afraid of', 'Around the house', 25), whole('toys', 'Fully wound', 'The toy shelf', 25),
    whole('library', 'Nothing overdue', 'The library', 25), whole('winter', 'Warm indoors', 'Winter', 25), whole('dungeon', 'Minded the step', 'The way down', 30), whole('deep', 'You were told not to', 'Further down', 35),
    { id: 'day', name: 'Today’s square', how: 'Finish a daily square.', points: 10, count: s => [Object.keys(s.days).length, 1] },
    { id: 'days', name: 'Enough for a small quilt', how: 'Finish 9 daily squares, on any days you like.', points: 25, count: s => [Object.keys(s.days).length, 9] },
    { id: 'by-eye', name: 'By eye', how: 'Finish 10 pictures from “The toy shelf” onwards without Check or Show me.', points: 30, special: true, count: s => [got(s, later, 2), 10] },
    { id: 'own-work', name: 'All my own work', how: 'Finish 15 pictures of one sampler without Check or Show me.', points: 25, special: true, count: s => [Math.max(...Object.keys(ORDER).map(k => got(s, ids(k), 2))), 15] },
    { id: 'loudest', name: 'Not afraid of it', how: 'Finish the loudest thing in the house without Check or Show me.', points: 25, special: true, when: s => s.done.vacuum === 2 },
    { id: 'no-unpick', name: 'Never unpicked', how: 'Finish a picture at least 12 squares wide without taking back a single square.', points: 25, special: true },
    { id: 'bare', name: 'It is all in the head', how: 'Finish a picture at least 10 squares wide and tall without marking any square empty.', points: 25, special: true },
    { id: 'long-thread', name: 'One long thread', how: 'Stitch 13 squares in one go.', points: 10, special: true },
    { id: 'petted', name: 'She felt that', how: 'Pet Midna’s finished picture until she purrs.', points: 5, special: true, secret: true },
  ],
};
