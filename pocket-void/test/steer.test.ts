import test from 'node:test';
import assert from 'node:assert/strict';
import { Run } from '../src/game.ts';
import { Steer, thumb, trail } from '../src/steer.ts';
import { read } from '../src/store.ts';
import { stage } from '../src/stages.ts';
const DT = 1 / 120;
/** Runs a stage with taps or a held finger. A held finger keeps its place on the screen, so it stays the same way from the hole. */
function drive(n: number, seconds: number, hand: Steer, off: { x: number; z: number } | null) {
  const run = new Run(stage(n), {}, true);
  for (let i = 0; i < seconds * 120; i++) { const h = run.hole, w = hand.way(DT, h, off && { x: h.x + off.x, z: h.z + off.z }); run.step(w.x, w.z); run.happenings.length = 0; }
  return run;
}
test('a tap travels to the spot and stops there', () => {
  const run = new Run(stage(1), {}, true), hand = new Steer(), spot = { x: run.hole.x + 3, z: run.hole.z - 4 };
  hand.press(); hand.lift(spot, run.stage.w, run.stage.d);
  for (let i = 0; i < 120 * 6; i++) { const w = hand.way(DT, run.hole, null); run.step(w.x, w.z); }
  assert.ok(Math.hypot(run.hole.x - spot.x, run.hole.z - spot.z) < 0.35); assert.equal(hand.goal, null); assert.ok(Math.hypot(run.hole.vx, run.hole.vz) < 0.05);
});
test('holding keeps going until the finger lifts, and lifting then stops', () => {
  const hand = new Steer(); hand.press(); const run = drive(1, 1, hand, { x: 3, z: 0 }), x = run.hole.x;
  assert.ok(x > 2.5); hand.lift({ x: 6, z: 0 }, run.stage.w, run.stage.d); assert.equal(hand.goal, null);
  assert.deepEqual(hand.way(DT, run.hole, null), { x: 0, z: 0 });
});
test('a finger resting on the hole does not move it', () => { const hand = new Steer(); hand.press(); const run = drive(1, 1, hand, { x: 0.2, z: 0.1 }); assert.ok(Math.hypot(run.hole.vx, run.hole.vz) < 0.01); });
test('holding any way on any stage keeps the hole on the board', () => {
  for (let n = 1; n <= 20; n++) for (const [x, z] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) {
    const hand = new Steer(); hand.press(); const run = drive(n, 0.6, hand, { x, z }); assert.ok(Number.isFinite(run.hole.x) && Math.abs(run.hole.x) <= run.stage.w / 2 && Math.abs(run.hole.z) <= run.stage.d / 2);
  }
});
test('the open picnic can be crossed from edge to edge, right up to the rim', () => {
  const s = stage(1); for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const hand = new Steer(); hand.press(); const h = drive(1, 7, hand, { x: x * 4, z: z * 4 }).hole; assert.ok(x ? Math.abs(h.x) > s.w / 2 - 1.2 : Math.abs(h.z) > s.d / 2 - 1.2, `${x},${z}: ${h.x},${h.z}`); }
});
test('a tap on something out of reach gives up instead of pushing for ever', () => {
  const run = new Run(stage(1), {}, true), hand = new Steer(); hand.press(); hand.lift({ x: 500, z: -500 }, run.stage.w, run.stage.d);
  for (let i = 0; i < 120 * 12; i++) { const w = hand.way(DT, run.hole, null); run.step(w.x, w.z); } assert.equal(hand.goal, null);
});
test('the joystick: rests in the middle, points where the thumb is, and is at full speed before the rim and beyond it', () => {
  assert.deepEqual(thumb(0, 0), { x: 0, z: 0 }); assert.deepEqual(thumb(0.1, -0.05), { x: 0, z: 0 });
  assert.deepEqual(thumb(0, -0.8), { x: 0, z: -1 }); assert.deepEqual(thumb(3, 0), { x: 1, z: 0 });
  const slow = thumb(0.3, 0), slant = thumb(-0.6, 0.6); assert.ok(slow.x > 0.15 && slow.x < 0.6); assert.ok(Math.abs(Math.hypot(slant.x, slant.z) - 1) < 1e-9 && slant.x < 0 && slant.z > 0);
});
test('the joystick held up travels up and stops when let go', () => {
  const run = new Run(stage(1), {}, true), z = run.hole.z, w = thumb(0, -1); for (let i = 0; i < 120; i++) run.step(w.x, w.z);
  assert.ok(run.hole.z < z - 2.5); for (let i = 0; i < 60; i++) run.step(0, 0); assert.ok(Math.hypot(run.hole.vx, run.hole.vz) < 0.05);
});
test('where the joystick sits: floating unless chosen, also for an older or damaged save', () => {
  for (const k of ['free', 'left', 'middle', 'right']) assert.equal(read(JSON.stringify({ stick: k })).stick, k);
  assert.equal(read('{"side":"left"}').stick, 'left'); for (const t of [null, '{}', '{"side":"middle"}', '{"stick":"up"}', '{"stick":7}']) assert.equal(read(t).stick, 'free');
});
test('a floating joystick trails a thumb past its rim, so turning back answers within a short slide', () => {
  const m = { x: 100, y: 100, r: 68 }; trail(m, 140, 100); assert.deepEqual(m, { x: 100, y: 100, r: 68 });
  trail(m, 100, -100); assert.ok(Math.abs(m.y + 32) < 1e-9 && m.x === 100);
  assert.ok(thumb(0, (0 - m.y) / m.r).z > 0, 'a thumb that came back 100 dots already travels down');
});
