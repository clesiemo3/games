import test from 'node:test';
import assert from 'node:assert/strict';
import { planted } from '../../scripts/planted.ts';
import { begin } from '../src/rules.ts';
import { TASKS } from '../src/story.ts';
import { open } from '../src/store.ts';

test('a save from a stranger cannot bring code along', () => {
  const state = { ...begin(7), under: [{ k: 'wool', n: 2, i: 900 }, null], done: TASKS.filter(t => t.chapter < 9).map(t => t.id) }, save = { v: 1, state, hist: [state], say: ['intro0'], tips: ['cart'], sound: true, feats: ['crab'] };
  assert.deepEqual(open(JSON.stringify(save))?.say, ['intro0']);
  planted({ ...save, hist: [] }, open);
});
