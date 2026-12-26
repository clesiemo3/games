// How two copies of a save become one, for the optional sign-in. Nothing earned is lost, and joining again changes nothing: every part is a set or a best.
import type { Merge } from '../../shared/merges.ts';
type Any = Record<string, any>;
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0), either = (a: Any = {}, b: Any = {}, how: (a: any, b: any) => unknown): Any => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].sort().map(k => [k, how(a[k], b[k])]));
export const join: Merge = (_base, mine, theirs) => ({
  ...theirs, ...mine, done: [...new Set([...(mine.done ?? []), ...(theirs.done ?? [])])].sort(), best: either(mine.best, theirs.best, (a, b) => Math.max(num(a), num(b))),
  seen: either(mine.seen, theirs.seen, (a, b) => a === true || b === true), taught: mine.taught === true || theirs.taught === true,
});
