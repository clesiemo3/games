// A hundred boards, one new idea at a time. Levels 1 to 30 and the daily board never change (test/pinned.test.ts).
// The move counts and star marks at the bottom come from scripts/balance.ts.
import { FREE, hash, type Goal, type Make, type Spec } from './rules.ts';
export type Level = Spec & { stars: [number, number]; tip?: Tip };
export type Tip = 'swap' | 'pick' | 'zip' | 'puff' | 'wild' | 'cover' | 'item' | 'combo' | 'block' | 'lock' | 'cover2' | 'block2' | 'shape' | 'split' | 'order' | 'belt' | 'guest' | 'ring' | 'spot';
type Plan = { map: string; goals: [Goal['t'], number?, (number | Make)?][]; kinds?: number; needs?: Make; items?: [number, number]; belt?: Record<number, 1 | -1>; tip?: Tip };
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
  // From here: order boxes, the moving shelf, visitors, bells and place settings. `npm run balance` numbers them.
  { map: '......../......../......../......../.Q....Q./..Q..Q../...QQ.../........', goals: [['order']], kinds: 4, tip: 'order' },
  { map: '-......-/......../.Q....R./......../......../.R....Q./......../-......-', goals: [['order'], pick(3, 24)] },
  { map: '......../......../......../QRQRRQRQ/......../......../........', goals: [['order']], kinds: 4 },
  { map: '--....--/-......-/......../.cccccc./.cQccRc./......../-......-/--....--', goals: [['cover'], ['order']] },
  { map: OPEN, goals: [['make', 6, 'zip'], pick(2, 34)], kinds: 6 },
  { map: '...--.../...--.../.Q.--.R./...--.../.R.--.Q./...--.../...--...', goals: [pick(0, 30), ['make', 3, 'zip']], kinds: 4, needs: 'zip' },
  { map: '..i..i../......../......../.Q.RR.Q./......../......../........', goals: [['item'], ['order']], kinds: 4 },
  { map: '1......1/......../..Q..Q../...cc.../...cc.../..R..R../......../1......1', goals: [['order'], ['block'], ['cover']] },
  { map: OPEN, goals: [['score', 9000]], kinds: 4 },
  { map: '......../.l....l./..QRRQ../..R..R../..Q..Q../..RQQR../.l....l./........', goals: [['order']], kinds: 4 },
  { map: '---..---/--....--/-..CC..-/..CCCC../..CCCC../-..CC..-/--....--/---..---', goals: [['cover']] },
  { map: '......../......../111..111/......../QR....RQ/......../......../........', goals: [['order'], ['block']] },
  { map: '-......-/......../......../...hv.../......../......../......../-......-', goals: [['combo', 2], pick(0, 40)] },
  { map: 'Q......Q/.cc..cc./.cR..Rc./...--.../...--.../.cS..Sc./.cc..cc./Q......Q', goals: [['order'], ['cover']], kinds: 4 },
  { map: '......../......../......../cccccccc/cccccccc/......../........', goals: [['cover']], belt: { 4: 1 }, tip: 'belt' },
  { map: '-......-/......../......../......../......../......../......../-......-', goals: [pick(1, 30), pick(4, 30)], belt: { 2: 1, 5: -1 } },
  { map: '......../..i..i../......../......../......../......../........', goals: [['item']], kinds: 4, items: [4, 2], belt: { 6: 1 } },
  { map: '--....--/-......-/......../QR....RQ/......../......../-......-/--....--', goals: [['order']], belt: { 3: 1 } },
  { map: OPEN, goals: [['make', 4, 'puff'], pick(1, 40)], kinds: 4, needs: 'puff' },
  { map: '......../.222222./......../......../......../cccccccc/cccccccc', goals: [['block'], ['cover']], belt: { 3: -1 } },
  { map: 'cccccccc/......../-......-/--....--/--....--/-......-/......../cccccccc', goals: [['cover']], kinds: 4, belt: { 0: 1, 7: -1 } },
  { map: OPEN, goals: [pick(0, 30), pick(2, 30), pick(4, 30)], kinds: 6, belt: { 1: 1, 3: -1, 5: 1 } },
  { map: 'CC....CC/C......C/......../...QR.../...RQ.../......../C......C/CC....CC', goals: [['cover'], ['order']], kinds: 4 },
  { map: '.i.--.i./......../......../1111.111/......../......../........', goals: [['item'], ['block']], kinds: 4, items: [2, 2] },
  { map: '......../......../..llll../..lccl../..lccl../..llll../......../........', goals: [['cover'], ['score', 8000]], kinds: 4 },
  { map: '---..---/--.QQ.--/-......-/......../cccccccc/-......-/--....--/---..---', goals: [['order'], ['cover']], belt: { 3: 1 } },
  { map: OPEN, goals: [['make', 10, 'zip'], ['make', 2, 'wild']], kinds: 4 },
  { map: '......../3......3/.3....3./..3..3../..3..3../.3....3./3......3/........', goals: [['block']] },
  { map: '......../......../..Q..R../......../cccccccc/..R..Q../......../........', goals: [['order'], ['cover']], belt: { 3: 1, 6: -1 } },
  { map: '......../.g....g./..g..g../...gg.../...gg.../..g..g../.g....g./........', goals: [['guest']], tip: 'guest' },
  { map: '-......-/......../.g....g./......../...cc.../..cccc../.g....g./-......-', goals: [['guest'], ['cover']] },
  { map: '--....--/-......-/..g..g../......../......../..g..g../-......-/--....--', goals: [['guest'], pick(2, 36)] },
  { map: '......../.gg..gg./......../11111111/......../......../........', goals: [['guest'], ['block']] },
  { map: '...--.../.g.--.g./...--.../...--.../...--.../.g.--.g./...--...', goals: [['guest']], kinds: 4 },
  { map: '......../.Q....R./..g..g../......../..g..g../.R....Q./........', goals: [['guest'], ['order']], kinds: 4 },
  { map: OPEN, goals: [['score', 12000]], kinds: 4 },
  { map: '......../..g..g../......../......../......../......../gcccccg./cccccccc', goals: [['guest'], ['cover']], belt: { 5: 1 } },
  { map: '..i..i../......../......../.g.gg.g./......../......../-......-', goals: [['item'], ['guest']], kinds: 4, items: [3, 2] },
  { map: 'CCCCCCCC/......../......../-......-/--....--/---..---/---..---', goals: [['cover']] },
  { map: '......../.lg..gl./.l....l./...gg.../...gg.../.l....l./.lg..gl./........', goals: [['guest']] },
  { map: 'Q..cc..R/...cc.../...cc.../ccc--ccc/ccc--ccc/...cc.../...cc.../R..cc..Q', goals: [['cover'], ['order']], kinds: 4 },
  { map: OPEN, goals: [pick(0, 28), pick(1, 28), pick(5, 28)], kinds: 6 },
  { map: '-......-/g......g/.222222./......../.cccccc./g......g/......../-......-', goals: [['guest'], ['block'], ['cover']], kinds: 4 },
  { map: '..cccc../.c....c./c..gg..c/c......c/c......c/c..gg..c/.c....c./..cccc..', goals: [['cover'], ['guest']], kinds: 4 },
  { map: '......../......../......../..B..B../......../......../......../........', goals: [['ring', 8]], tip: 'ring' },
  { map: '......../......../...BB.../.cccccc./.cccccc./......../......../........', goals: [['ring', 3], ['cover']] },
  { map: '--....--/-......-/.B....B./......../......../.B....B./-......-/--....--', goals: [['ring', 6], pick(3, 30)] },
  { map: '......../.Q....R./......../...BB.../......../.R....Q./......../........', goals: [['order'], ['ring', 4]] },
  { map: '22....22/2......2/......../...B..../....B.../......../2......2/22....22', goals: [['block'], ['ring', 2]], kinds: 4 },
  { map: '...--.../.B.--.B./...--.../...--.../...--.../.c.--.c./ccc--ccc', goals: [['ring', 3], ['cover']], kinds: 4 },
  { map: OPEN, goals: [['combo', 3], ['score', 8000]], kinds: 4 },
  { map: '......../..g..g../......../.B....B./......../..g..g../......../........', goals: [['ring', 5], ['guest']] },
  { map: '......../......../..B..B../......../cccccccc/cccccccc/........', goals: [['ring', 4], ['cover']], belt: { 3: 1 } },
  { map: '.i....i./......../......../...cc.../B..cc..B/......../........', goals: [['item'], ['cover'], ['ring', 2]], kinds: 4, items: [3, 2] },
  { map: '......../.CC..CC./...--.../.Q.--.R./...--.../.CC..CC./........', goals: [['cover'], ['order']], kinds: 4 },
  { map: OPEN, goals: [['make', 4, 'puff'], pick(3, 45)], needs: 'puff' },
  { map: '---..---/--.gg.--/-.3333.-/......../...BB.../-.cccc.-/--....--/---..---', goals: [['block'], ['guest'], ['cover']] },
  { map: '......../Q.l..l.R/.Q....R./cccccccc/cccccccc/.R....Q./R.l..l.Q/........', goals: [['order'], ['cover']], kinds: 4, belt: { 2: -1, 4: 1 } },
  { map: '-......-/.1....1./..B..B../...cc.../...cc.../..1111../......../-......-', goals: [['block'], ['ring', 3], ['cover']] },
  { map: '......../......../..Y..X../...XY.../...YX.../..X..Y../......../........', goals: [['spot']], kinds: 4, tip: 'spot' },
  { map: '-......-/......../.X....Y./......../......../.Y....X./......../-......-', goals: [['spot'], pick(3, 24)], kinds: 4 },
  { map: '......../......../...XY.../..Z..X../..Y..Z../...ZX.../......../........', goals: [['spot']], kinds: 4 },
  { map: '......../.g....g./......../.X.YY.X./......../.B....B./......../........', goals: [['spot'], ['guest'], ['ring', 2]], kinds: 4 },
  { map: OPEN, goals: [['score', 15000]], kinds: 4 },
  { map: '--....--/-......-/..XccY../..cccc../..cccc../..YccX../-......-/--....--', goals: [['spot'], ['cover']], kinds: 4 },
  { map: '......../Q......R/......../.XY..YX./......../cccccccc/......../........', goals: [['order'], ['spot'], ['cover']], kinds: 4, belt: { 4: 1 } },
  { map: '..i..i../......../.X....Y./......../11....11/......../.Y....X./........', goals: [['item'], ['spot'], ['block']], kinds: 4, items: [2, 2] },
  { map: '...--.../.X.--.Y./.g.--.g./...--.../.B.--.B./.Y.--.X./...--...', goals: [['spot'], ['guest'], ['ring', 2]], kinds: 4 },
  { map: 'CC....CC/C.Q..R.C/..X..Y../...BB.../...gg.../..Y..X../C.R..Q.C/CC....CC', goals: [['spot'], ['order'], ['cover']], kinds: 4 },
  { map: '---..---/--.XY.--/-.Q..R.-/..g..g../.cccccc./-.B..B.-/--.cc.--/---..---', goals: [['spot'], ['order'], ['guest'], ['cover']], kinds: 4 },
];
// [moves, moves left for two stars, moves left for three]
const TUNED: [number, number, number][] = [
  [12, 7, 9], [21, 8, 11], [19, 7, 10], [21, 6, 10], [21, 8, 12], [14, 5, 7],
  [22, 5, 9], [29, 18, 22], [22, 7, 11], [21, 8, 13], [23, 9, 13], [20, 3, 6],
  [11, 4, 6], [28, 9, 15], [21, 4, 8], [21, 8, 13], [26, 10, 17], [17, 3, 6],
  [24, 6, 11], [27, 5, 10], [24, 5, 8], [16, 4, 7], [29, 8, 13], [17, 4, 7],
  [21, 5, 9], [32, 6, 11], [14, 3, 5], [36, 7, 13], [23, 3, 6], [24, 6, 9],
  [12, 5, 8], [15, 4, 6], [11, 4, 6], [10, 3, 5], [33, 8, 13], [20, 5, 8],
  [11, 3, 5], [19, 6, 10], [10, 3, 6], [15, 4, 7], [10, 2, 3], [22, 10, 14],
  [22, 7, 11], [16, 4, 7], [10, 4, 5], [10, 3, 4], [12, 3, 5], [10, 3, 5],
  [10, 4, 6], [18, 5, 8], [10, 4, 6], [18, 4, 6], [14, 3, 6], [13, 4, 7],
  [10, 3, 5], [16, 6, 9], [14, 4, 6], [25, 5, 9], [10, 3, 5], [12, 4, 6],
  [10, 3, 5], [17, 3, 5], [10, 3, 5], [10, 5, 6], [10, 4, 6], [13, 4, 7],
  [11, 3, 5], [14, 4, 7], [20, 6, 10], [10, 4, 5], [18, 6, 10], [28, 5, 9],
  [10, 3, 4], [10, 3, 5], [15, 4, 6], [10, 4, 5], [12, 3, 5], [13, 4, 6],
  [12, 3, 5], [15, 5, 8], [16, 4, 7], [11, 2, 4], [10, 3, 5], [12, 4, 6],
  [14, 4, 6], [20, 4, 8], [11, 2, 4], [10, 5, 6], [10, 4, 6], [17, 7, 10],
  [15, 5, 8], [13, 4, 6], [10, 2, 4], [15, 5, 8], [10, 3, 5], [10, 3, 5],
  [13, 3, 5], [25, 10, 15], [14, 4, 7], [10, 3, 5],
];

export const LEVELS: Level[] = PLANS.map((p, i) => {
  const count = p.kinds ?? 5, wanted = p.goals.flatMap(g => g[0] === 'pick' ? [g[2] as number] : []);
  const kinds = [0, 1, 2, 3, 4, 5]; // leave out a different piece each time, but never one that is wanted
  for (let drop = 5 - (i % 6); kinds.length > count; drop = (drop + 1) % 6) if (kinds.includes(drop) && !wanted.includes(drop)) kinds.splice(kinds.indexOf(drop), 1);
  return {
    map: p.map.split('/'), kinds, moves: TUNED[i][0], stars: [TUNED[i][1], TUNED[i][2]], needs: p.needs, tip: p.tip, belt: p.belt,
    items: p.items && { total: p.items[0], atOnce: p.items[1] },
    goals: p.goals.map(([t, n = 0, what]) => ({ t, n, ...(t === 'pick' ? { k: what as number } : t === 'make' ? { s: what as Make } : {}) })),
  };
});
export const starsFor = (level: Level, left: number) => left >= level.stars[1] ? 3 : left >= level.stars[0] ? 2 : 1;
export const levelSeed = (level: number, attempt: number) => hash(`level ${level} try ${attempt}`);

/** The first level of each chapter on the map (their names are in the themes). */
export const CHAPTERS = [0, 6, 12, 18, 24, 30, 37, 44, 52, 59, 66, 74, 81, 89];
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
