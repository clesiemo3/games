import test from 'node:test';
import assert from 'node:assert/strict';
import { ALBUM, newlyUnlocked } from '../src/album-data.ts';
import { NAMED } from '../src/art.ts';

test('the album has ten different cats, the real six first and open', () => {
  assert.equal(new Set(ALBUM.map(c => c.name)).size, 10);
  assert.deepEqual(ALBUM.slice(0, 6).map(c => c.name), NAMED);
  assert.deepEqual(ALBUM.map(c => c.at), [0, 0, 0, 0, 0, 0, 2, 5, 10, 20]);
  assert.ok(ALBUM.every(c => c.words));
});

test('each page is announced once, when its count is reached', () => {
  assert.deepEqual(newlyUnlocked(0, 0), []);
  assert.deepEqual(newlyUnlocked(1, 2), [ALBUM[6].name]);
  assert.deepEqual(newlyUnlocked(0, 1), []);
  assert.deepEqual(newlyUnlocked(4, 10), [ALBUM[7].name, ALBUM[8].name]);
  const seen = Array.from({ length: 40 }, (_, i) => newlyUnlocked(i, i + 1)).flat();
  assert.deepEqual(seen, ALBUM.slice(6).map(c => c.name));
});
