// Adds up what the saves show. No page or storage here, so the tests can run it. Saves are untrusted: nothing may throw.
import { earned, points, progress, TOTAL, type Feat, type FeatList } from '../../shared/feats.ts';

/** A save as text, from this device or the account. Null if there is none or it is damaged. */
export function parse(text: unknown): object | null {
  try { const v = typeof text === 'string' ? JSON.parse(text) : null; return v && typeof v === 'object' && !Array.isArray(v) ? v : null; } catch { return null; }
}

export type Row = { feat: Feat; got: boolean; have: number; need: number }; // need is 0 where there is nothing to count
export type Game = { list: FeatList; rows: Row[]; done: number; points: number };

/** One game, joining the copies: earned on either counts, and a progress bar shows the further one. */
export function tally(list: FeatList, saves: (object | null)[]): Game {
  const here = saves.filter(s => s !== null), got = new Set(here.flatMap(s => [...earned(list, s)]));
  const rows = list.list.map(feat => {
    let have = 0, need = 0;
    for (const s of here.length ? here : [{}]) { const c = progress(feat, s); if (c && c[1] > 0 && (!need || c[0] / c[1] > have / need)) [have, need] = c; }
    return { feat, got: got.has(feat.id), have, need };
  });
  return { list, rows, done: got.size, points: points(list, got) };
}

export const score = (games: Game[]) => ({ have: games.reduce((n, g) => n + g.points, 0), of: games.length * TOTAL });

// Fixed points, not shares of the maximum, so that a new game never takes a title away.
export const TITLES: [number, string][] = [
  [0, 'Kitten'], [50, 'Apprentice Napper'], [150, 'Button Collector'], [350, 'Very Good Fetcher'], [600, 'Biscuit Knight'],
  [950, 'Keeper of the Treats'], [1400, 'Quilt Wizard'], [1950, 'Grand Pouncer'], [2600, 'Head Librarian Cat'], [3300, 'Duke of Second Breakfast'], [4000, 'Legend of the Whole Litter'],
];
export function title(have: number) {
  let i = 0;
  while (i + 1 < TITLES.length && have >= TITLES[i + 1]![0]) i++;
  const next = TITLES[i + 1];
  return { name: TITLES[i]![1], from: TITLES[i]![0], next: next ? { name: next[1], at: next[0], need: next[0] - have } : null };
}

/** Grand achievements across games: ribbons only, no points. */
export function ribbons(games: Game[]) {
  const every = (name: string, how: string, test: (g: Game) => boolean) => {
    const have = games.filter(test).length;
    return { name, how, have, need: games.length, got: games.length > 0 && have === games.length };
  };
  return [
    every('A Paw in Every Door', 'Earn something in every game.', g => g.done > 0),
    every('Something Special', 'Earn a special ✦ achievement in every game.', g => g.rows.some(r => r.got && r.feat.special)),
    every('Halfway Everywhere', 'Reach 250 points in every game.', g => g.points >= TOTAL / 2),
    every('Every Last Crumb', 'Earn everything in every game.', g => g.rows.length > 0 && g.done === g.rows.length),
  ];
}

/** The achievements nearest to done, at most two a game. Secrets stay secret. With little started, easy first goals fill the list. */
export function closest(games: Game[], most = 5, least = 3) {
  const open = games.flatMap(game => game.rows.filter(r => !r.got && !r.feat.secret && r.need > 0).map(row => ({ game, row })));
  open.sort((a, b) => b.row.have / b.row.need - a.row.have / a.row.need || a.row.need - b.row.need || a.row.feat.points - b.row.feat.points);
  const picked: typeof open = [], used = new Map<Game, number>();
  for (const one of open) {
    const n = used.get(one.game) ?? 0;
    // Not started: only enough to make a list, one from each game.
    if (picked.length >= (one.row.have ? most : least) || n >= (one.row.have ? 2 : 1)) continue;
    used.set(one.game, n + 1); picked.push(one);
  }
  return picked;
}

/** The points per game, in the form shared/feats.ts keeps under SCORES. Games not listed here keep theirs. */
export function scores(games: Game[], before: unknown): string {
  return JSON.stringify({ ...parse(before), ...Object.fromEntries(games.map(g => [g.list.game, g.points])) });
}
