// Thirty boards, one new idea at a time. The move counts and star marks at the bottom come from scripts/balance.ts.
import { FREE, hash, type Goal, type Make, type Spec } from './rules.ts';
export type Level = Spec & { stars: [number, number]; tip?: Tip };
export type Tip = 'swap' | 'pick' | 'zip' | 'puff' | 'wild' | 'cover' | 'item' | 'combo' | 'block' | 'lock' | 'cover2' | 'block2' | 'shape' | 'split';
type Plan = { map: string; goals: [Goal['t'], number?, (number | Make)?][]; kinds?: number; needs?: Make; items?: [number, number]; tip?: Tip };
const OPEN = '......../......../......../......../......../......../......../........';
const pick = (k: number, n: number): [Goal['t'], number, number] => ['pick', n, k];

const PLANS: Plan[] = [
  { map: '-......-/......../......../......../......../......../......../-......-', kinds: 4, goals: [['score', 4000]], tip: 'swap' },
  { map: '......../......../......../......../......../......../........', goals: [pick(0, 30)], tip: 'pick' },
  { map: OPEN, goals: [['make', 3, 'zip'], pick(1, 30)], needs: 'zip', tip: 'zip' },
  { map: '-......-/......../......../......../......../......../......../-......-', goals: [pick(2, 32), pick(3, 32)] },
  { map: OPEN, goals: [['make', 2, 'puff'], ['score', 6000]], needs: 'puff', tip: 'puff' },
  { map: '......../......../.cccccc./.cccccc./.cccccc./.cccccc./......../........', goals: [['cover']], tip: 'cover' },
  { map: '--....--/-......-/......../......../......../......../-......-/--....--', goals: [['score', 7000]], tip: 'shape' },
  { map: OPEN, goals: [['make', 2, 'wild'], pick(4, 30)], needs: 'wild', tip: 'wild' },
  { map: 'cc....cc/c......c/...cc.../..cccc../..cccc../...cc.../c......c/cc....cc', goals: [['cover']] },
  { map: '..i..i../......../......../......../......../......../........', goals: [['item']], tip: 'item' },
  { map: '......../......../......../...hp.../......../......../......../........', goals: [['combo', 2], pick(5, 40)], tip: 'combo' },
  { map: '---..---/--....--/-......-/......../......../-......-/--....--/---..---', goals: [pick(1, 28), pick(2, 28)] },
  { map: '......../......../......../.111111./.1....1./.111111./......../........', goals: [['block']], tip: 'block' },
  { map: '...ii.../......../......../-......-/-......-/......../........', goals: [['item']], items: [4, 2] },
  { map: '......../1......1/......../1.1..1.1/.1.11.1./1.1..1.1/......../1......1', goals: [['block'], ['score', 9000]] },
  { map: '......../......../..l..l../.l....l./......../..l..l../cccccccc/cccccccc', goals: [['cover']], tip: 'lock' },
  { map: '.c.--.c./.c.--.c./...--.../...--.../...--.../...--.../.c.--.c./.c.--.c.', goals: [['cover']], tip: 'split' },
  { map: '......../......../.CC..CC./.CC..CC./...CC.../.CC..CC./.CC..CC./........', goals: [['cover']], tip: 'cover2' },
  { map: '..i..i../......../......../11111111/......../......../........', goals: [['item'], ['block']], items: [3, 2] },
  { map: OPEN, kinds: 6, goals: [pick(0, 26), pick(3, 26), pick(5, 26)] },
  { map: '2......2/.2....2./......../..2222../..2222../......../.2....2./2......2', goals: [['block']], tip: 'block2' },
  { map: '......../clccccl./.cc..cc./.c.--.c./.c.--.c./.cc..cc./.lcccclc/........', goals: [['cover']] },
  { map: '.i....i./......../.l....l./..1..1../......../-..11..-/-......-', goals: [['item']], items: [3, 2] },
  { map: '-......-/......../.c.cc.c./cccccccc/.c2cc2c./2c.cc.c2/.2....2.', goals: [['cover'], ['block']] },
  { map: '--....--/-......-/......../......../......../......../-......-/--....--', goals: [['make', 8, 'zip'], ['make', 2, 'puff']] },
  { map: 'cc----cc/c......c/......../......../......../c......c/cc----cc', goals: [['cover'], pick(2, 40)] },
  { map: '......../......../2.2..2.2/cccccccc/CCCCCCCC/1.1..1.1/......../........', goals: [['cover'], ['block']] },
  { map: '...ii.../......../l.l..l.l/......../11.--.11/...--.../...--...', goals: [['item'], ['score', 9000]], items: [3, 2] },
  { map: '......../......../.222222./.2....2./.2....2./.222222./......../........', goals: [['block'], pick(4, 45)] },
  { map: '.i.--.i./......../.cc..cc./.cl..lc./2.c..c.2/.1....1./........', goals: [['item'], ['cover'], ['block']], items: [3, 2] },
];
// [moves, moves left for two stars, moves left for three]
const TUNED: [number, number, number][] = [
  [12, 7, 9], [21, 8, 11], [19, 7, 10], [21, 6, 10], [21, 8, 12], [14, 5, 7],
  [22, 5, 9], [29, 18, 22], [22, 7, 11], [21, 8, 13], [23, 9, 13], [20, 3, 6],
  [11, 4, 6], [28, 9, 15], [21, 4, 8], [21, 8, 13], [26, 10, 17], [17, 3, 6],
  [24, 6, 11], [27, 5, 10], [24, 5, 8], [16, 4, 7], [29, 8, 13], [17, 4, 7],
  [21, 5, 9], [32, 6, 11], [14, 3, 5], [36, 7, 13], [23, 3, 6], [24, 6, 9],
];

export const LEVELS: Level[] = PLANS.map((p, i) => {
  const count = p.kinds ?? 5, wanted = p.goals.flatMap(g => g[0] === 'pick' ? [g[2] as number] : []);
  const kinds = [0, 1, 2, 3, 4, 5]; // leave out a different piece each time, but never one that is wanted
  for (let drop = 5 - (i % 6); kinds.length > count; drop = (drop + 1) % 6) if (kinds.includes(drop) && !wanted.includes(drop)) kinds.splice(kinds.indexOf(drop), 1);
  return {
    map: p.map.split('/'), kinds, moves: TUNED[i][0], stars: [TUNED[i][1], TUNED[i][2]], needs: p.needs, tip: p.tip,
    items: p.items && { total: p.items[0], atOnce: p.items[1] },
    goals: p.goals.map(([t, n = 0, what]) => ({ t, n, ...(t === 'pick' ? { k: what as number } : t === 'make' ? { s: what as Make } : {}) })),
  };
});
export const starsFor = (level: Level, left: number) => left >= level.stars[1] ? 3 : left >= level.stars[0] ? 2 : 1;
export const levelSeed = (level: number, attempt: number) => hash(`level ${level} try ${attempt}`);

/** No limit, no goals, no losing. */
export const ENDLESS: Spec = { map: OPEN.split('/'), kinds: [0, 1, 2, 3, 4], moves: FREE, goals: [] };
export const MILESTONE = 10000; // points between helper gifts in endless

/** The same board for everyone on one date: a shape, a few extras, 25 moves, best score. */
const SHAPES = [
  OPEN, '-......-/......../......../......../......../......../......../-......-', '--....--/-......-/......../......../......../......../-......-/--....--',
  '......../......../......../...--.../...--.../......../......../........', '......../......../-......-/-......-/-......-/-......-/......../........',
  '.--..--./......../......../......../......../......../......../........', '......../......../......../......../-......-/--....--/---..---',
];
export const DAILY_MOVES = 25;
export function daily(date: string): { spec: Spec; seed: number } {
  let n = hash('thrice nice ' + date) >>> 0;
  const seed = n | 0, roll = (max: number) => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return Math.floor(n / 4294967296 * max); };
  const map = SHAPES[roll(SHAPES.length)].split('/').map(r => [...r]), h = map.length, extra = '.c1l'[roll(4)], extra2 = '.hp'[roll(3)];
  if (extra !== '.') for (let q = 0; q < 6; q++) { const x = roll(4), y = 2 + roll(h - 4); if (map[y][x] === '.') map[y][x] = map[y][7 - x] = extra; }
  if (extra2 !== '.') { const x = roll(4), y = roll(h); if (map[y][x] === '.') map[y][x] = map[y][7 - x] = extra2; }
  const kinds = [0, 1, 2, 3, 4, 5]; kinds.splice(roll(6), 1);
  return { seed, spec: { map: map.map(r => r.join('')), kinds, moves: DAILY_MOVES, goals: [] } };
}
