// node --test cast/cast.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { add, all, list, remove, KINDS, TRAITS, FILES } from './store.mjs';
import { ideas } from './score.ts';
import { PATTERNS, recolourCat, recolourDog } from './coats.ts';
import { cat, dogPicture } from '../catnap-quilt/src/art.ts';

const at = (p: string) => new URL(p, import.meta.url).pathname;
const read = (f: string) => JSON.parse(readFileSync(at(f), 'utf8'));
const chars = list(FILES.public), { games, places } = read('./places.json');
const ids = games.map((g: any) => g.id);

test('the list is complete and ids are unique', () => {
  assert.ok(chars.length >= 40);
  assert.equal(new Set(chars.map((c: any) => c.id)).size, chars.length);
  assert.equal(new Set(chars.map((c: any) => c.name.toLowerCase())).size, chars.length);
  for (const c of chars) {
    assert.ok(c.name && c.personality && c.looks && KINDS.includes(c.kind) && typeof c.real === 'boolean', c.id);
    assert.ok(c.traits.every((t: string) => TRAITS.includes(t)), c.id);
  }
  for (const n of ['Midna', 'Lene', 'Toby', 'Cassian', 'Chego', 'Triscuit', 'Winston', 'Umbreon', 'Buster']) assert.ok(chars.some((c: any) => c.name === n), n);
});
test('real pets have their own he or she, and their words keep to it', () => {
  const want: Record<string, string> = { midna: 'she', lene: 'she', triscuit: 'she', umbreon: 'she', toby: 'he', cassian: 'he', chego: 'he', winston: 'he', buster: 'he' };
  for (const [id, p] of Object.entries(want)) {
    const c = chars.find((x: any) => x.id === id);
    assert.equal(c.pronoun, p, id);
    assert.doesNotMatch(`${c.personality} ${c.looks}`, p === 'she' ? /\b(he|his|him)\b/i : /\b(she|her|hers)\b/i, id);
  }
});
test('every game named exists', () => {
  for (const id of ids) assert.ok(existsSync(at(`../${id}`)), id);
  for (const c of chars) for (const a of c.appears) assert.ok(ids.includes(a.game), `${c.id}: ${a.game}`);
  for (const p of places) assert.ok(ids.includes(p.game), p.id);
});
test("every place's file exists", () => {
  for (const p of places) assert.ok(existsSync(at(`../${p.file}`)), `${p.id}: ${p.file}`);
  assert.equal(new Set(places.map((p: any) => p.id)).size, places.length);
});
test('new coats recolour the real drawings', () => {
  for (const [i, p] of PATTERNS.entries()) {
    const svg = cat(i, true);
    for (const c of [p.fur, ...p.marks]) assert.ok(svg.includes(c), `${i} ${c}`);
    const out = recolourCat(svg, { base: i, fur: '#123456', eye: '#abcdef' });
    assert.ok(out.includes('#123456') && out.includes('#abcdef'), String(i));
  }
  assert.ok(recolourDog(dogPicture(1), { base: 1, fur: '#eeddcc', collar: '#00ff00' }).includes('#eeddcc'));
});
test('suggestions fit the kind, and real pets are never swallowed', () => {
  const midna = chars.find((c: any) => c.id === 'midna');
  const got = ideas(midna, places);
  assert.ok(got.length && got.every(x => x.place.kinds.includes('cat')));
  assert.ok(!got.some(x => x.place.id === 'void-thing'));
});
test('the form saves to the right list, safely', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cast-')), files = { public: join(dir, 'a.json'), private: join(dir, 'b.json'), backups: join(dir, 'old') };
  writeFileSync(files.public, '{"characters":[]}');
  const base = { name: 'Test <b>Cat</b>', kind: 'cat', real: true, private: false, personality: 'Naps.', looks: 'Grey.', coat: { base: 1, fur: '#AABBCC', junk: 1 }, extra: 'no' };
  const a = add(base, files), b = add({ ...base, name: 'Hidden', private: true }, files);
  assert.equal(a.name, 'Test b Cat /b'); assert.equal(a.coat.fur, '#aabbcc'); assert.ok(!('extra' in a) && !('junk' in a.coat));
  assert.deepEqual([list(files.public).length, list(files.private).length], [1, 1]);
  assert.equal(all(files).find((c: any) => c.id === b.id).private, true);
  assert.ok(existsSync(join(files.backups, 'a.json.bak')));
  assert.throws(() => add(base, files), /already/);
  assert.throws(() => add({ ...base, name: 'X', kind: 'dragon' }, files), /kind/);
  assert.throws(() => add({ ...base, name: 'Y', coat: { base: 1, fur: 'red' } }, files), /Colours/);
  assert.ok(remove(a.id, files) && remove(b.id, files));
  writeFileSync(files.public, 'broken');
  assert.throws(() => add(base, files)); assert.equal(readFileSync(files.public, 'utf8'), 'broken');
});
