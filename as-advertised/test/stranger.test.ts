import test from 'node:test';
import assert from 'node:assert/strict';
import { planted } from '../../scripts/planted.ts';
import { blank, read } from '../src/store.ts';

test('a save from a stranger cannot bring code along', () => {
  const save = { ...blank(), coins: 5, best: 90, won: [3, 4], perks: { ...blank().perks, wind: 1 }, feats: ['rug'] };
  assert.deepEqual(read(JSON.stringify(save)).won, [3, 4]);
  planted(save, read);
});
