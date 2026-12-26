// How two copies of a save become one (see `Merge` in ../../shared/merges.ts).
// Time passes on every device at once, so what it earns must never be added up: two phones left alone for the same night would give two nights.
// So the run, with its kibble, clock, Dreams, parties and buttons, comes whole from whichever side is further along. What was found, met, finished
// or reached is joined by keeping the better of the two. The rule gives the same answer whichever side asks.
import type { Merge } from '../../shared/merges.ts';
import { plain } from '../../shared/merges.ts';
type Any = Record<string, any>;
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const best = (a: Any = {}, b: Any = {}) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].sort().map(k => [k, Math.max(num(a[k]), num(b[k]))]));
const both = (a: unknown, b: unknown) => [...new Set([...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])])].sort();
/** Further along: more Dreams ever, then more naps, then more earned since. The text decides a tie, so that both devices agree. */
function further(a: Any, b: Any): boolean {
  for (const by of [(s: Any) => num(s.dreamt), (s: Any) => num(s.naps), (s: Any) => num(s.run?.earned), (s: Any) => num(s.deep), (s: Any) => num(s.at)]) { const x = by(a), y = by(b); if (x !== y) return x > y; }
  return plain(a) >= plain(b);
}
const wealth = (s: Any) => num(s.buttons) + num(s.sewn);
export const merge: Merge = (base, mine, theirs) => {
  const lead = further(mine, theirs) ? mine : theirs, was = num(base?.sewn);
  // Sewing done on both sides was paid for on both sides, out of the richer purse.
  const sewn = Math.max(num(mine.sewn), num(theirs.sewn), was + Math.max(0, num(mine.sewn) - was) + Math.max(0, num(theirs.sewn) - was));
  const same = plain(mine.gear) === plain(theirs.gear), purse = same ? num(lead.buttons) : Math.max(0, Math.min(Math.max(num(mine.buttons), num(theirs.buttons)), Math.max(wealth(mine), wealth(theirs)) - sewn));
  return {
    ...lead, buttons: purse, sewn: same ? num(lead.sewn) : sewn, deep: Math.max(num(mine.deep), num(theirs.deep)), ended: !!(mine.ended || theirs.ended),
    gear: best(mine.gear, theirs.gear), slept: best(mine.slept, theirs.slept), stats: best(mine.stats, theirs.stats), done: both(mine.done, theirs.done), seen: both(mine.seen, theirs.seen),
  };
};
