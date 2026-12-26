import test from 'node:test'; import assert from 'node:assert/strict';
import { planted } from '../../scripts/planted.ts'; import { checkFeats } from '../../scripts/feats-check.ts'; import { plain } from '../../shared/merges.ts';
import { FEATS } from '../src/feats.ts'; import { couch } from '../src/merge.ts'; import { KEY, blank, next, opened, read } from '../src/store.ts';
const full = () => ({ ...blank(), got: Object.fromEntries(Array.from({ length: 90 }, (_, i) => [i + 1, 2])), days: Object.fromEntries([1, 2, 3, 4, 5].map(d => [`2027-01-0${d}`, 1 + d % 2])), far: { easy: 10, medium: 11, hard: 12 }, row: 3, best: 10, dinners: 400, seen: ['gaps', 'walk'], feats: ['two'] });
test('a save from a stranger cannot bring code along, and a damaged one opens', () => { const s = full(); assert.deepEqual(read(JSON.stringify(s)), s); planted(s, read); for (const t of ['{{', null, '[]', '5', '{"got":7,"far":null}']) assert.deepEqual(read(t), blank()); const some = read('{"got":{"1":2,"2":9,"3":1,"99":1}}'); assert.deepEqual([some.got, next(some), opened(some)], [{ 1: 2, 3: 1 }, 2, 5]); });
test('achievements keep to the rules', () => { assert.equal(FEATS.key, KEY); checkFeats(FEATS, blank(), full()); });
test('two copies of a save become one, whichever side asks', () => {
  const base = { ...blank(), got: { 1: 1 }, dinners: 10 }, m = { ...base, got: { 1: 2, 2: 1 }, dinners: 14, seen: ['walk'] }, t = { ...base, got: { 1: 1, 3: 2 }, far: { easy: 4, medium: 0, hard: 0 }, dinners: 13, days: { '2027-01-01': 1 } }, a = couch(base, m, t), b = couch(base, t, m);
  assert.deepEqual(a.got, { 1: 2, 2: 1, 3: 2 }); assert.equal(a.dinners, 17); assert.equal(a.far.easy, 4); assert.equal(plain(a), plain(b)); assert.equal(plain(couch(a, a, a)), plain(a)); assert.deepEqual(read(JSON.stringify(a)), a); couch(null, blank(), t);
});
