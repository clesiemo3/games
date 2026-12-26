// Achievements. Read by the page at /games/achievements/ too, so nothing here may touch the page or the store.
import type { FeatList } from '../../shared/feats.ts';
const done = (s: any) => Object.keys(s.got).length, stars = (s: any) => Object.values(s.got).filter(v => v === 2).length;
const far = (id: string, name: string, n: number, points: number) => ({ id, name, how: n === 1 ? 'Empty your first couch.' : `Empty ${n} numbered couches.`, points, count: (s: any): [number, number] => [done(s), n] });
const star = (id: string, name: string, n: number, points: number) => ({ id, name, how: `Earn ${n} stars: numbered couches emptied without Undo or a hint.`, points, count: (s: any): [number, number] => [stars(s), n] });
const run = (h: string, name: string, points: number) => ({ id: `endless-${h}`, name, how: `Empty 10 endless couches on ${h}.`, points, count: (s: any): [number, number] => [s.far[h], 10] });
export const FEATS: FeatList = {
  game: 'off-the-couch', title: 'Off the Couch', key: 'off-the-couch-1', list: [
    far('first', 'A seat at last', 1, 5), far('living', 'The living room is yours', 15, 15), far('porch', 'Out by the gaps', 30, 20), far('study', 'One at a time, please', 45, 25), far('bedroom', 'Rise and shine', 60, 30), far('den', 'Dogs are not allowed', 75, 35), far('attic', 'Every couch in the house', 90, 60),
    star('stars-20', 'Twenty stars', 20, 15), star('stars-50', 'Fifty stars', 50, 30), star('stars-90', 'Not one step back', 90, 45),
    run('easy', 'And another couch', 10), run('medium', 'How many couches are there?', 15), run('hard', 'The furniture shop', 30),
    { id: 'days', name: 'Couch of the day', how: 'Empty 5 daily couches. Any five.', points: 10, count: s => [Object.keys(s.days).length, 5] },
    { id: 'day-star', name: 'Fresh from the oven', how: 'Empty a daily couch without Undo or a hint.', points: 10, special: true, when: s => Object.values(s.days).includes(2) },
    { id: 'two', name: 'Two dinners, two taps', how: 'Send six cats to dinner with two taps in a row.', points: 20, special: true },
    { id: 'light', name: 'Standing room only', how: 'Empty a couch of 12 cats or more, never with more than 3 cats waiting on cushions.', points: 20, special: true },
    { id: 'lie-in', name: 'Let sleeping cats lie', how: 'Make a cat who was asleep the very last one off.', points: 20, special: true },
    { id: 'last-word', name: 'The kitten has the last word', how: 'Make a kitten the very last one off.', points: 20, special: true },
    { id: 'row', name: 'Steady hands', how: 'Empty 10 couches in a row, each with 12 cats or more, without Undo or a hint.', points: 35, special: true, count: s => [s.best, 10] },
    { id: 'ninety', name: 'The hardest couch', how: 'Earn the star of couch 90.', points: 25, special: true, when: s => s.got[90] === 2 },
    { id: 'poke', name: 'I said, fast asleep', how: 'Tap the same sleeping cat five times.', points: 5, special: true, secret: true },
  ],
};
