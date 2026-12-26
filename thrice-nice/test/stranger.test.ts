import test from 'node:test';
import assert from 'node:assert/strict';
import { planted } from '../../scripts/planted.ts';
import { LEVELS } from '../src/levels.ts';
import { newGame } from '../src/rules.ts';
import { blank, repair } from '../src/store.ts';

test('a save from a stranger cannot bring code along', () => {
  const run = { mode: 'level' as const, level: 0, extra: 0, date: '2026-12-25', gifts: 0, state: newGame(LEVELS[0]!, 7) };
  const save = { ...blank(), days: { '2026-12-25': 900 }, taught: ['swap'], endless: 5, feats: ['first'], runs: { level: run, daily: { ...run, mode: 'daily' as const } } };
  assert.ok(repair(JSON.stringify(save)).runs.level);
  planted(save, repair);
});

import { checkFeats } from '../../scripts/feats-check.ts';
import { FEATS } from '../src/feats.ts';
test('achievements keep to the rules, and a full save earns all it can show', () => {
  checkFeats(FEATS, blank(), { ...blank(), stars: LEVELS.map(() => 3), endless: 200000, days: { '2027-01-01': 20000 } });
  assert.deepEqual(repair(JSON.stringify({ ...blank(), feats: ['two-big', '<img>', 7] })).feats, ['two-big']);
});
