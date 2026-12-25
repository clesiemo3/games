import test from 'node:test';
import assert from 'node:assert/strict';
import { cat, tongueOut } from '../src/art.ts';

test('tongues: none unless asked for, random on quilts, and the same each time a quilt is opened', () => {
  const pink = '#f08a9b', share = (which: number) => Array.from({ length: 3000 }, (_, i) => tongueOut(which, 'A' + i.toString(36).toUpperCase().padStart(5, '0'), i % 36)).filter(Boolean).length / 3000;
  for (let i = 0; i < 10; i++) { assert.ok(!cat(i).includes(pink)); assert.ok(cat(i, false, true).includes(pink)); }
  assert.ok(Math.abs(share(1) - 0.25) < 0.04, `${share(1)}`); assert.ok(Math.abs(share(0) - 0.667) < 0.04, `${share(0)}`);
  assert.equal(tongueOut(2, 'A0CATS', 5), tongueOut(2, 'A0CATS', 5));
});
