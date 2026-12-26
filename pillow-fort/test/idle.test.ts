import test from 'node:test';
import assert from 'node:assert/strict';
import { Idle, OFTEN, WAIT } from '../src/idle.ts';
/** A pretend clock: twenty looks a second. */
const pass = (i: Idle, seconds: number, free = true, cat = 'toby', level = 'a') => { for (let n = 0; n < seconds * 20; n++) i.tick(0.05, free, cat, level); return i.open; };
test('the box opens after the wait, not before, and folds when the player aims', () => { const i = new Idle(); assert.equal(pass(i, WAIT - 0.5), false); assert.equal(pass(i, 1), true); assert.equal(pass(i, 60), true); pass(i, 0.1, false); assert.equal(i.open, false); });
test('a touch or another cat starts the wait again', () => { const i = new Idle(); pass(i, WAIT - 1); i.touched(); assert.equal(pass(i, WAIT - 1), false); assert.equal(pass(i, WAIT - 1, true, 'chego'), false); assert.equal(pass(i, 2, true, 'chego'), true); assert.equal(pass(i, 1, true, 'midna'), false); });
test('never while the player is not free: a drag, a flight, a window, a lesson', () => { const i = new Idle(); assert.equal(pass(i, 100, false), false); assert.equal(pass(i, WAIT - 1), false); });
test('twice for one cat in one level, then it stays shut; a new level or another cat counts afresh', () => {
  const i = new Idle(); for (let n = 0; n < OFTEN; n++) { assert.equal(pass(i, WAIT + 1), true); pass(i, 1, false); } assert.equal(pass(i, 100), false);
  assert.equal(pass(i, WAIT + 1, true, 'midna'), true); assert.equal(pass(i, 100), false); assert.equal(pass(i, WAIT + 1, true, 'toby', 'b'), true);
});
