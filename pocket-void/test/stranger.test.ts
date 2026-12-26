import test from 'node:test';
import assert from 'node:assert/strict';
import { planted } from '../../scripts/planted.ts';
import { blank, read } from '../src/store.ts';

test('a save from a stranger cannot bring code along', () => {
  const save = { ...blank(), stars: { 1: 3 }, best: { 1: 40 }, clean: ['4'], calm: ['2'], daily: ['2026-12-25'], eaten: 9, feats: ['won-5'] };
  assert.deepEqual(read(JSON.stringify(save)), save);
  planted(save, read);
});
