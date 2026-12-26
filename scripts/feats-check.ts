// The rules every game's list of achievements keeps to. In a game's test: `checkFeats(FEATS, blank())`.
import assert from 'node:assert/strict';
import { TOTAL, earned, type FeatList } from '../shared/feats.ts';
/** `fresh` is the save of somebody who has not played; `full`, if given, one that should earn everything the save can show. */
export function checkFeats(l: FeatList, fresh: unknown, full?: unknown) {
  assert.equal(new Set(l.list.map(f => f.id)).size, l.list.length, 'ids differ');
  for (const f of l.list) { assert.match(f.id, /^[a-z0-9-]{1,40}$/); assert.ok(f.name.length <= 32, `${f.name}: long name`); assert.ok(f.how.length <= 110, `${f.id}: long text`); assert.ok(f.points > 0 && f.points % 5 === 0); }
  assert.equal(l.list.reduce((n, f) => n + f.points, 0), TOTAL, 'points add up');
  assert.ok(l.list.length >= 12 && l.list.length <= 24); assert.ok(l.list.filter(f => f.special).length >= 4, 'special challenges');
  assert.equal(earned(l, fresh).size, 0, 'nothing earned before playing'); assert.equal(earned(l, null).size, 0); assert.equal(earned(l, {}).size, 0);
  if (full) for (const f of l.list) if (f.when || f.count) assert.ok(earned(l, full).has(f.id), `${f.id} can be earned`);
}
