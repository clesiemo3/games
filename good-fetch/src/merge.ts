// How two copies of a save become one, for the optional sign-in. Nothing earned is lost: records keep the better side,
// and counts add up what each side gained since `base`, the copy both sides last agreed on.
import type { Merge } from '../../shared/merges.ts';
type Any = Record<string, any>;
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const each = (a: Any = {}, b: Any = {}, how: (a: unknown, b: unknown, k: string) => number): Any => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].sort().map(k => [k, how(a[k], b[k], k)]));
const most = (a: unknown, b: unknown) => Math.max(num(a), num(b));
const grown = (base: unknown, mine: unknown, theirs: unknown) => Math.max(num(theirs) + Math.max(0, num(mine) - num(base)), num(mine));
const both = <T>(a: T[] = [], b: T[] = []) => [...new Set([...a, ...b])];
const text = (v: any) => (v ? `${v.seed} ${v.n} ${v.balls}` : '');
export const fetch: Merge = (base, mine, theirs) => ({
  ...theirs, ...mine, stars: each(mine.stars, theirs.stars, most), misses: each(mine.misses, theirs.misses, most), best: most(mine.best, theirs.best),
  days: Object.fromEntries(Object.entries(each(mine.days, theirs.days, most)).slice(-400)),
  full: both<number>(mine.full, theirs.full).sort((a, b) => a - b), skip: both<number>(mine.skip, theirs.skip).sort((a, b) => a - b), seen: both<string>(mine.seen, theirs.seen).sort(),
  lit: grown(base?.lit, mine.lit, theirs.lit), fetched: grown(base?.fetched, mine.fetched, theirs.fetched), cats: each(mine.cats, theirs.cats, (a, b, k) => grown(base?.cats?.[k], a, b)),
  run: text(mine.run) === text(base?.run) ? theirs.run ?? null : mine.run ?? null, // the endless string cannot be joined: the side that moved on wins
});
