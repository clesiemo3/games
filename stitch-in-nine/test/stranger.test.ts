import test from 'node:test';
import assert from 'node:assert/strict';
import { planted } from '../../scripts/planted.ts';
import { checkFeats } from '../../scripts/feats-check.ts';
import { plain } from '../../shared/merges.ts';
import { IDS } from '../src/book.ts';
import { FEATS } from '../src/feats.ts';
import { stitch } from '../src/merge.ts';
import { KEY, blank, isOpen, next, read } from '../src/store.ts';
const half = 'hum' + '0120'.repeat(7).slice(0, 25);
const full = () => ({ ...blank(), done: Object.fromEntries(IDS.map(id => [id, 2])), days: Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`2026-12-1${i}`, 1])), parts: { midna: half, 'day-2026-12-26': half }, seen: ['drag', 'zoom'], stitches: 9000, last: 'midna', auto: true, feats: ['bare', 'petted'] });
test('a save from a stranger cannot bring code along', () => {
  const s = full(); assert.deepEqual(read(JSON.stringify(s)), s); planted(s, read); assert.deepEqual(read('{{'), blank()); assert.deepEqual(read(null), blank()); assert.deepEqual(read('{"done":[1],"parts":{"midna":"9"},"days":{"x":1},"stitches":-4}'), blank());
  assert.equal(read('{"done":{"heart":1,"midna":7}}').done.midna, undefined); assert.ok(read('{"done":{"laterpicture":1}}').done.laterpicture);
});
test('samplers open after four pictures of the one before', () => { const s = blank(); assert.equal(next(s), 'heart'); assert.ok(isOpen(0, s) && !isOpen(1, s)); for (const id of IDS.slice(0, 4)) s.done[id] = 1; assert.ok(isOpen(1, s) && !isOpen(2, s)); });
test('achievements keep to the rules', () => { assert.equal(FEATS.key, KEY); checkFeats(FEATS, blank(), full()); });
test('two copies of a save become one, whichever side asks', () => {
  const a25 = '1'.repeat(25), b25 = '1'.repeat(20) + '00000', base = { ...blank(), done: { heart: 1 }, parts: { fish: b25, crown: b25 }, stitches: 50 };
  const m = { ...base, done: { heart: 2, fish: 1 }, parts: { crown: a25 }, stitches: 80, seen: ['drag'] }, t = { ...base, done: { heart: 1, star: 1 }, days: { '2026-12-26': 1 }, parts: { fish: b25, crown: b25, mug: b25 }, stitches: 60 };
  const a = stitch(base, m, t), b = stitch(base, t, m); assert.deepEqual(a.done, { fish: 1, heart: 2, star: 1 }); assert.deepEqual(a.parts, { crown: a25, mug: b25 }); assert.equal(a.stitches, 90); assert.deepEqual(a.days, { '2026-12-26': 1 });
  assert.equal(plain(a), plain(b)); assert.equal(plain(stitch(a, a, a)), plain(a)); assert.deepEqual(read(JSON.stringify(a)), a); stitch(null, blank(), t);
});
