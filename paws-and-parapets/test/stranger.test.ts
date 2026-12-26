import test from 'node:test';
import assert from 'node:assert/strict';
import { planted } from '../../scripts/planted.ts';
import * as S from '../src/sim.ts';
import { blank, read } from '../src/store.ts';

test('a save from a stranger cannot bring code along', () => {
  const g = S.newBattle(13, 7, false, 1); g.coins = 999; S.dig(g, 0); S.place(g, 0, 'wizard');
  const save = { ...blank(), stars: { 1: 3 }, endless: { 1: 12 }, met: ['cucumber'], feats: ['first'], battle: S.pack(g) };
  assert.deepEqual(read(JSON.stringify(save)), save);
  planted(save, read);
});
