import test from 'node:test';
import assert from 'node:assert/strict';
import { planted } from '../../scripts/planted.ts';
import { begin } from '../src/rules.ts';
import { open } from '../src/store.ts';

test('a save from a stranger cannot bring code along', () => {
  const state = begin(7), save = { v: 1, state, hist: [state], say: ['intro0'], tips: ['cart'], sound: true };
  assert.deepEqual(open(JSON.stringify(save))?.say, ['intro0']);
  planted({ ...save, hist: [] }, open);
});
