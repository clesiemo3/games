import test from 'node:test';
import assert from 'node:assert/strict';
import { rng } from '../src/rng.ts';
import { Steer } from '../src/steer.ts';
test('after keys, a pause or leaving the window, a small mouse movement never throws the squad across the road', () => {
  for (const breakOff of [(s: Steer) => s.keys(-4), (s: Steer) => { s.hover(-4); s.letGo(); }, (s: Steer) => { s.hover(-4); s.loseMouse(); }]) {
    const s = new Steer(); s.hover(0); s.hover(0.1); breakOff(s); const was = s.target;
    s.hover(3); assert.equal(s.target, was, 'the first sighting moves nothing'); s.hover(3.03); assert.ok(Math.abs(s.target - was) < 0.06);
  }
});
test('the squad never moves more than 1.6 times as far as the hand, whatever order things happen in', () => {
  const s = new Steer(), r = rng(3); let mouse: number | null = null, finger: number | null = null;
  for (let i = 0; i < 20000; i++) {
    const was = s.target, k = r(), x = (r() * 2 - 1) * 7; let hand = 0;
    if (k < 0.4) { hand = mouse === null ? 0 : Math.abs(x - mouse); s.hover(x); mouse = x; }
    else if (k < 0.7) { hand = finger === null ? 0 : Math.abs(x - finger); s.drag(1, x); if (finger !== null) finger = x; }
    else if (k < 0.8) { s.down(1, x); finger ??= x; } else if (k < 0.85) { s.down(2, x); s.up(2); } else if (k < 0.9) { s.up(1); finger = null; } else if (k < 0.95) { s.loseMouse(); mouse = null; } else { hand = 0.2; s.keys(0.2); mouse = null; }
    assert.ok(Math.abs(s.target - was) <= hand * 1.6 + 1e-9);
  }
});
test('the squad catches up with the mouse, and turning back at the edge works at once', () => {
  const s = new Steer(); s.keys(-3); for (let i = 0; i < 400; i++) s.hover(Math.sin(i / 9) * 3); assert.ok(Math.abs(s.target - Math.sin(399 / 9) * 3) < 0.05);
  s.letGo(); s.down(1, 0); s.drag(1, 40); const edge = s.target; s.drag(1, 39); assert.ok(s.target < edge - 1);
});
