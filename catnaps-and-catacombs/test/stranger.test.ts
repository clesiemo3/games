import test from 'node:test';
import assert from 'node:assert/strict';
import { planted } from '../../scripts/planted.ts';
import { blank, read } from '../src/store.ts';
import { merge } from '../src/merge.ts';
import { plain } from '../../shared/merges.ts';
import type { Save } from '../src/store.ts';

const full = (): Save => { const s = blank(9); Object.assign(s, { at: 1.7e12, lent: 50, owed: 3, deep: 60, buttons: 31.5, sewn: 40, dreamt: 90, naps: 3, tree: { paws: 2, long: 1 }, done: ['three'], camp: ['rat'], seen: ['0e', 'gear'], feats: ['cellar'],
  picks: { fighter: [1, 2] }, gear: { lid: 3, sock: 1 }, slept: { rat: 50, goblin: 7 }, team: 1 });
  s.teams[1] = { front: ['fighter', 'monk'], back: ['wizard', 'cleric'], worn: { fighter: ['lid', 'sock'] } };
  Object.assign(s.run, { best: 33, kibble: 5e6, earned: 6e6, time: 900, levels: { fighter: 40, wizard: 38 }, place: 'pantry', odd: 'claws' }); s.run.spots.stairs = { floor: 32, room: 2, stuck: 33, held: 4 }; return s; };
test('a save from a stranger cannot bring code along', () => {
  const s = full(); assert.deepEqual(read(JSON.stringify(s)), s); planted(s, read);
});
test('damaged saves open', () => {
  for (const t of ['', '{', 'null', '[]', '7', '{"run":null}', '{"deep":-4,"run":{"best":1e999,"kibble":"x","spots":[]},"teams":[{"front":["fighter","fighter"]}]}', '{"deep":9e99,"buttons":1e400}']) {
    const s = read(t); assert.ok(s.teams[0].front.length + s.teams[0].back.length > 0); assert.ok(s.deep >= 1 && s.run.best <= s.deep && Number.isFinite(s.buttons)); }
  const poor = full(); poor.dreamt = 1; assert.deepEqual(read(JSON.stringify(poor)).tree, {}, 'nobody spends more than they earned');
});
test('two devices: nothing earned by waiting is counted twice', () => {
  const base = full(), a = full(), b = full();
  // Both lay on a table for the same eight hours.
  a.at += 8 * 3600e3; b.at += 8 * 3600e3; a.run.kibble += 4e6; a.run.earned += 4e6; a.buttons += 20; b.run.kibble += 3.9e6; b.run.earned += 3.9e6; b.buttons += 19; a.slept.rat += 100; b.slept.rat += 98;
  const m = merge(base, a, b); assert.equal(m.run.kibble, a.run.kibble); assert.equal(m.buttons, a.buttons); assert.equal(m.slept.rat, 150); assert.equal(m.at, a.at);
  assert.equal(plain(merge(base, b, a)), plain(m), 'both devices agree'); assert.equal(plain(merge(base, m, b)), plain(m)); assert.equal(plain(merge(m, m, m)), plain(m)); assert.equal(plain(merge(null, a, b)), plain(m));
});
test('two devices: finds, friends and firsts from both sides stay', () => {
  const base = full(), a = full(), b = full(); a.naps++; a.dreamt += 30; a.run.earned = 5; a.run.best = 2; a.run.spots.stairs = { floor: 2, room: 0, stuck: 0, held: 0 };
  b.gear.spoon = 1; b.deep = 64; b.done.push('bare'); b.slept.ghost = 45; b.run.earned = 9e6; b.gear.lid = 4; b.buttons -= 10; b.sewn += 10;
  const m = merge(base, a, b), r = read(JSON.stringify(m)); assert.equal(m.dreamt, 120); assert.equal(m.run.best, 2); assert.equal(m.deep, 64); assert.deepEqual(m.done, ['bare', 'three']); assert.equal(m.gear.spoon, 1); assert.equal(m.slept.ghost, 45);
  assert.ok(m.buttons + m.sewn <= Math.max(a.buttons + a.sewn, b.buttons + b.sewn) && m.buttons <= 21.5, 'the sewing was paid for'); assert.equal(r.gear.lid, 4);
  assert.equal(plain(merge(base, b, a)), plain(m)); assert.equal(plain(merge(b, m, b)), plain(m));
});
