import test from 'node:test';
import assert from 'node:assert/strict';
import { toGlass, toStage, viewOf } from '../src/view.ts';
test('only a touch screen held upright is turned', () => {
  assert.equal(viewOf(390, 844, true).turned, true); assert.equal(viewOf(844, 390, true).turned, false); assert.equal(viewOf(700, 900, false).turned, false);
  const v = viewOf(390, 844, true); assert.deepEqual([v.w, v.h], [844, 390]); const n = viewOf(700, 900, false); assert.equal(n.w, 700); assert.ok(n.h < 500 && n.top > 200);
});
test('fingers and stage agree both ways, in every size', () => { for (const [w, h, t] of [[844, 390, true], [780, 360, true], [390, 844, true], [360, 780, true], [1280, 800, false], [700, 900, false]] as const) { const v = viewOf(w, h, t); for (const [x, y] of [[0, 0], [17, 200], [w, h], [w / 2, h / 3]]) { const s = toStage(v, x, y); assert.deepEqual(toGlass(v, s.x, s.y), { x, y }); } } });
test('on a turned stage the finger moves as the player sees it', () => {
  const v = viewOf(390, 844, true), a = toStage(v, 200, 400); // the player holds the phone turned to the left: glass down is right, glass left is down
  const right = toStage(v, 200, 450), down = toStage(v, 150, 400); assert.ok(right.x - a.x === 50 && right.y === a.y); assert.ok(down.y - a.y === 50 && down.x === a.x); assert.deepEqual(toGlass(v, 0, 0), { x: 390, y: 0 }); // the stage's top left corner is the glass's top right
});
