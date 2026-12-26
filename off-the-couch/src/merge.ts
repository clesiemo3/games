// How two copies of a save become one, for the optional sign-in. Records keep the better side; dinners add up what each side gained since `base`.
import type { Merge } from '../../shared/merges.ts';
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0), most = (a: unknown, b: unknown) => Math.max(num(a), num(b));
const each = (a: Record<string, any> = {}, b: Record<string, any> = {}) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].sort().map(k => [k, most(a[k], b[k])]));
export const couch: Merge = (base, mine, theirs) => ({
  ...theirs, ...mine, got: each(mine.got, theirs.got), days: Object.fromEntries(Object.entries(each(mine.days, theirs.days)).slice(-400)), far: each(mine.far, theirs.far), row: most(mine.row, theirs.row), best: most(mine.best, theirs.best),
  dinners: Math.max(num(theirs.dinners) + Math.max(0, num(mine.dinners) - num(base?.dinners)), num(mine.dinners)), seen: [...new Set<string>([...(mine.seen ?? []), ...(theirs.seen ?? [])])].sort(),
});
