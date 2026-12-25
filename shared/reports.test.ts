import test from 'node:test';
import assert from 'node:assert/strict';
import { LONGEST, MOST, recorder } from './reports.ts';

const box = () => { const kept: Record<string, string> = {}; return { kept, getItem: (k: string) => kept[k] ?? null, setItem: (k: string, v: string) => { kept[k] = v; } }; };

test('a session that never ended is noticed by the next one, with its notes', () => {
  const b = box(), one = recorder('g', b, () => 0);
  assert.equal(one.before, null);
  one.note('level 3', true);
  const two = recorder('g', b, () => 0);
  assert.equal(two.before?.live, true); assert.deepEqual(two.before?.log, ['0.0 level 3']);
  two.live(false);
  assert.equal(recorder('g', b).before?.live, false, 'closed as it should be');
});
test('the record stays small and never holds a sign-in code', () => {
  const b = box(), r = recorder('g', b, () => 0);
  for (let i = 0; i < MOST + 30; i++) r.note(`tap ${i}`);
  r.note('ERROR at https://x/#signin=ABCD2345 ' + 'y'.repeat(999), true);
  assert.equal(r.me.log.length, MOST); assert.ok(r.me.log.every(x => x.length <= LONGEST)); assert.ok(!b.kept['reports:g']!.includes('ABCD2345'));
});
test('damaged or missing storage never stops the game', () => {
  const b = box(); b.kept['reports:g'] = '{"log":';
  assert.equal(recorder('g', b).before, null);
  const broken = { getItem() { throw new Error('off'); }, setItem() { throw new Error('off'); } };
  recorder('g', broken).note('fine', true);
});
