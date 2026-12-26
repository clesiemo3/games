// How two copies of a save become one, game by game. `base` is the copy both sides last agreed on (null at the first sign-in).
// Nothing earned is lost: records keep the better side, and counts add up what each side gained since `base`.
type Any = Record<string, any>;
export type Merge = (base: Any | null, mine: Any, theirs: Any) => Any;

/** The same text for the same content, whatever order it was written in. */
export const plain = (v: unknown): string => JSON.stringify(v, (_, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x)) ?? '';
export const same = (a: unknown, b: unknown) => plain(a) === plain(b);
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const keys = (...all: (Any | undefined)[]) => [...new Set(all.flatMap(o => Object.keys(o ?? {})))];
/** For each name, whatever `how` makes of the two values. */
const each = (mine: Any | undefined, theirs: Any | undefined, how: (a: any, b: any, k: string) => any): Any =>
  Object.fromEntries(keys(mine, theirs).map(k => [k, how(mine?.[k], theirs?.[k], k)]));
const most = (a: unknown, b: unknown) => Math.max(num(a), num(b));
const least = (a?: number, b?: number) => Math.min(a ?? Infinity, b ?? Infinity);
const longer = (a: any[] = [], b: any[] = [], how = most) => Array.from({ length: Math.max(a.length, b.length) }, (_, i) => how(a[i], b[i]));
const union = (a: any[] = [], b: any[] = []) => [...new Set([...a, ...b])];
/** A count that only goes up: what they have, plus what was gained here. */
const grown = (base: unknown, mine: unknown, theirs: unknown) => Math.max(num(theirs) + Math.max(0, num(mine) - num(base)), num(mine));
/** Something that cannot be joined: takes the side that changed, or this device's if both did. */
const pick = (base: unknown, mine: unknown, theirs: unknown) => (same(mine, base) ? theirs : mine);

const catnap: Merge = (base, mine, theirs) => {
  const twice: Record<string, number> = {}; // quilts finished on both sides count once
  const games = each(mine.games, theirs.games, (a, b, code) => {
    const old = base?.games?.[code];
    if (!a || !b) return a ?? b;
    if (a.counted && b.counted && !old?.counted) twice[code[0]!] = (twice[code[0]!] ?? 0) + 1;
    const counted = a.counted || b.counted;
    // A finished quilt beats a half-done one, unless that one is a finished quilt being played again.
    const newer = same(a, old) ? b : same(b, old) ? a : a.done !== b.done && !(a.done ? b : a).counted ? (a.done ? a : b) : b.at > a.at ? b : a;
    return counted ? { ...newer, counted } : newer;
  });
  return {
    ...theirs, ...mine, best: each(mine.best, theirs.best, least), days: union(mine.days, theirs.days).sort(), pastDays: union(mine.pastDays, theirs.pastDays).sort(),
    solved: each(mine.solved, theirs.solved, (a, b, k) => Math.max(most(a, b), grown(base?.solved?.[k], a, b) - (twice[k] ?? 0))),
    trail: union(mine.trail, theirs.trail).sort(), // finished trail quilts outlive the 200 games kept
    games: Object.fromEntries(Object.entries(games).sort((a, b) => b[1].at - a[1].at).slice(0, 200)),
  };
};

const thrice: Merge = (base, mine, theirs) => {
  const was = base ?? { helpers: { poke: 1, stir: 1 } }; // everyone starts with one of each
  return {
    ...theirs, ...mine, stars: longer(mine.stars, theirs.stars), endless: most(mine.endless, theirs.endless), taught: union(mine.taught, theirs.taught),
    days: Object.fromEntries(Object.entries(each(mine.days, theirs.days, most)).sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(0, 60)),
    tries: longer(mine.tries, theirs.tries), losses: pick(base?.losses, mine.losses, theirs.losses),
    helpers: each(mine.helpers, theirs.helpers, (a, b, k) => Math.min(9, Math.max(0, num(b) + num(a) - num(was.helpers?.[k])))),
    runs: Object.fromEntries(keys(mine.runs, theirs.runs).map(k => [k, pick(base?.runs?.[k], mine.runs?.[k], theirs.runs?.[k])]).filter(([, v]) => v)),
  };
};

/** As Advertised. `cost(level)` is the price of going up from `level`, `perk(id, level)` the same for a perk. Coins already spent count too, so anything bought on both sides is paid back. */
export const advertised = (cost: (level: number) => number, perk: (id: string, level: number) => number = () => 0): Merge => (base, mine, theirs) => {
  const paid = (levels: Any = {}, price: (id: string, level: number) => number) => Object.entries(levels).reduce((sum, [id, level]) => sum + Array.from({ length: num(level) }, (_, i) => price(id, i)).reduce((a, b) => a + b, 0), 0);
  const spent = (s: Any) => paid(s.up, (_, i) => cost(i)) + paid(s.perks, perk);
  const worth = (s: Any | null) => (s ? num(s.coins) + spent(s) : 0), up = each(mine.up, theirs.up, most);
  const perks = mine.perks || theirs.perks ? { perks: each(mine.perks, theirs.perks, most) } : {}; // a copy from before perks has none
  return {
    ...theirs, ...mine, up, ...perks, coins: Math.max(0, grown(worth(base), worth(mine), worth(theirs)) - spent({ up, ...perks })),
    won: longer(mine.won, theirs.won), best: most(mine.best, theirs.best), taught: !!(mine.taught || theirs.taught),
  };
};

const hole: Merge = (base, mine, theirs) => ({
  ...theirs, ...mine, stars: each(mine.stars, theirs.stars, most), best: each(mine.best, theirs.best, most), eaten: grown(base?.eaten, mine.eaten, theirs.eaten),
  clean: union(mine.clean, theirs.clean), calm: union(mine.calm, theirs.calm), daily: union(mine.daily, theirs.daily).sort().slice(-400), seen: union(mine.seen, theirs.seen),
  hole: pick(base?.hole, mine.hole, theirs.hole), taught: !!(mine.taught || theirs.taught),
});

const paws: Merge = (base, mine, theirs) => ({
  ...theirs, ...mine, stars: each(mine.stars, theirs.stars, most), endless: each(mine.endless, theirs.endless, most),
  met: union(mine.met, theirs.met), taught: most(mine.taught, theirs.taught), battle: pick(base?.battle ?? null, mine.battle ?? null, theirs.battle ?? null),
});

export { catnap, thrice, hole, paws };

/** Achievements from both sides, whatever else was chosen. Done for every game in sync.ts, so no rule above needs to. Sorted, or two devices would never agree. */
export const withFeats = (save: Any, mine: Any, theirs: Any): Any => {
  const all = union(Array.isArray(mine.feats) ? mine.feats : [], Array.isArray(theirs.feats) ? theirs.feats : []).sort();
  return all.length ? { ...save, feats: all } : save;
};
