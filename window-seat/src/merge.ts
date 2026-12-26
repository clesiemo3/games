// How two copies of a save become one, for the optional sign-in. Nothing earned is lost; `base` is the copy both sides last agreed on.
import { same, type Merge } from '../../shared/merges.ts';
type Any = Record<string, any>;
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0), most = (a: unknown, b: unknown) => Math.max(num(a), num(b));
const each = (a: Any = {}, b: Any = {}): Any => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].sort().map(k => [k, most(a[k], b[k])]));
const moved = (base: unknown, mine: unknown, theirs: unknown) => (same(mine ?? null, base ?? null) ? theirs ?? null : mine ?? null); // a game under way cannot be joined: the side that moved on wins
export const seat: Merge = (base, mine, theirs) => ({
  ...theirs, ...mine, stars: each(mine.stars, theirs.stars), days: Object.fromEntries(Object.entries(each(mine.days, theirs.days)).slice(-400)), best: most(mine.best, theirs.best), bestCats: most(mine.bestCats, theirs.bestCats),
  left: Math.max(num(theirs.left) + Math.max(0, num(mine.left) - num(base?.left)), num(mine.left)), warmed: most(mine.warmed, theirs.warmed), seen: [...new Set<string>([...(mine.seen ?? []), ...(theirs.seen ?? [])])].sort(), run: moved(base?.run, mine.run, theirs.run), at: moved(base?.at, mine.at, theirs.at),
});
