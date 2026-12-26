// How two copies of a save become one, for the optional sign-in. Nothing finished is lost, and counts add up what each side gained since
// `base`, the copy both sides last agreed on. An unfinished picture cannot be joined: the side with more squares filled in wins.
import type { Merge } from '../../shared/merges.ts';
type Any = Record<string, any>;
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const most = (a: Any = {}, b: Any = {}): Any => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].sort().map(k => [k, Math.max(num(a[k]), num(b[k]))]));
const full = (t = '') => t.replace(/[^12]/g, '').length;
export const stitch: Merge = (base, mine, theirs) => {
  const done = most(mine.done, theirs.done), days = most(mine.days, theirs.days), parts: Any = {};
  for (const id of [...new Set([...Object.keys(mine.parts ?? {}), ...Object.keys(theirs.parts ?? {})])].sort()) {
    const a = mine.parts?.[id], b = theirs.parts?.[id], was = base?.parts?.[id];
    if (!a || !b) { if (was !== (a ?? b)) parts[id] = a ?? b; } // unchanged since, and gone on the other side: it was finished or cleared there
    else parts[id] = a === was ? b : b === was ? a : full(a) !== full(b) ? (full(a) > full(b) ? a : b) : a > b ? a : b;
  }
  return { ...theirs, ...mine, done, days, parts, seen: [...new Set([...(mine.seen ?? []), ...(theirs.seen ?? [])])].sort(), stitches: Math.max(num(theirs.stitches) + Math.max(0, num(mine.stitches) - num(base?.stitches)), num(mine.stitches)) };
};
