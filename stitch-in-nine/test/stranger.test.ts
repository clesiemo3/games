import test from 'node:test';
import assert from 'node:assert/strict';
import { planted } from '../../scripts/planted.ts';
import { checkFeats } from '../../scripts/feats-check.ts';
import { plain } from '../../shared/merges.ts';
import { BOOK, IDS } from '../src/book.ts';
import { FEATS } from '../src/feats.ts';
import { earned } from '../../shared/feats.ts';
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
// The wall as it was first published, December 26, 2026. Never change this list: these ids are in people's saves.
const FIRST: Record<string, string> = {
  scraps: 'heart fish crown bone cap boat mug sock star apple tulip mouse paw key brolly yarn',
  cats: 'quilt cushion boxcat window behind loaf zoom lene wizard cassian helmet midna chego toby triscuit',
  dogs: 'bowl letter kennel umbreon buster slipper basket sofa hydrant ball lying scottie winston roast collar',
  house: 'bunny spray olive cone cucumber squirrel lamp toaster alarm bath fern pigeon gull box vacuum',
  toys: 'top crank tock tin train lucky teddy horse rocket duck crab cant gnome kite starfish',
  library: 'stack priya glasses spool globe odile marta watch roz worm bram ink scissors juno fenn',
  winter: 'flake tree gift feeder skate cocoa snowglobe bell wreath cabin robin owl ginger snowman penguin',
  dungeon: 'shield mimic skull ghost spider knight rat potion cube kobold bat goblin grump castle gristle',
  deep: 'marge hydra mummy hatch cinder scarab imp sphinx theodore lich wisp gargoyle jackal gorgon basilisk',
};
test('pictures added later take nothing from anybody', () => {
  const old = Object.values(FIRST).flatMap(l => l.split(' ')), won = (done: Record<string, number>) => earned(FEATS, { ...blank(), done });
  assert.equal(old.length, 136);
  for (const s of BOOK) assert.equal(s.ids.filter(id => FIRST[s.id].split(' ').includes(id)).join(' '), FIRST[s.id], `${s.id}: a picture was renamed, removed or moved`);
  const all = won(Object.fromEntries(old.map(id => [id, 1]))); for (const id of ['first', 'some', 'half', 'every', ...BOOK.map(s => 'all-' + s.id)]) assert.ok(all.has(id), id);
  assert.ok(!all.has('own-work')); assert.ok(!won(Object.fromEntries(old.slice(1).map(id => [id, 1]))).has('every'));
  for (const s of BOOK) { const one = won(Object.fromEntries(FIRST[s.id].split(' ').map(id => [id, 2]))); assert.ok(one.has('all-' + s.id) && one.has('own-work'), s.id); }
  const kept = read(JSON.stringify({ ...blank(), done: Object.fromEntries(old.map(id => [id, 2])), parts: { basilisk: half }, seen: ['ending'] })); assert.equal(Object.keys(kept.done).length, 136); assert.equal(kept.parts.basilisk, half); assert.equal(BOOK.flatMap(s => s.ids).find(id => !kept.done[id]), next(kept));
});
test('two copies of a save become one, whichever side asks', () => {
  const a25 = '1'.repeat(25), b25 = '1'.repeat(20) + '00000', base = { ...blank(), done: { heart: 1 }, parts: { fish: b25, crown: b25 }, stitches: 50 };
  const m = { ...base, done: { heart: 2, fish: 1 }, parts: { crown: a25 }, stitches: 80, seen: ['drag'] }, t = { ...base, done: { heart: 1, star: 1 }, days: { '2026-12-26': 1 }, parts: { fish: b25, crown: b25, mug: b25 }, stitches: 60 };
  const a = stitch(base, m, t), b = stitch(base, t, m); assert.deepEqual(a.done, { fish: 1, heart: 2, star: 1 }); assert.deepEqual(a.parts, { crown: a25, mug: b25 }); assert.equal(a.stitches, 90); assert.deepEqual(a.days, { '2026-12-26': 1 });
  assert.equal(plain(a), plain(b)); assert.equal(plain(stitch(a, a, a)), plain(a)); assert.deepEqual(read(JSON.stringify(a)), a); stitch(null, blank(), t);
});
