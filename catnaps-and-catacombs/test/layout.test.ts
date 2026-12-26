import test from 'node:test';
import assert from 'node:assert/strict';
import { catSpot, catWidth, foeSpot, foeWidth } from '../src/layout.ts';
import { short, span } from '../src/words.ts';
// The stage at phone sizes and in a big window: width, height of the room.
const STAGES = [[360, 220], [384, 273], [390, 232], [412, 290], [620, 340], [680, 514]];
test('everybody stands inside the picture, and the two sides stay apart', () => {
  for (const [w, h] of STAGES) {
    let right = 0;
    for (const row of [0, 1] as const) for (const n of [1, 2, 3]) for (let i = 0; i < n; i++) { const s = catSpot(row, i, n), half = catWidth(w, h) * 0.36; assert.ok(s.x * w - half > -2, `${w}: cat ${row}${i} of ${n}`); assert.ok(s.y <= 1 && s.y * h - catWidth(w, h) * 1.13 > 34, `${w}: head of cat ${row}${i} is under the note`); right = Math.max(right, s.x * w + half); }
    for (const big of [true, false]) for (let i = 0; i < 5; i++) { const s = foeSpot(i, big), half = foeWidth(big && i ? 1 : 1.2, big && !i, w, h) * 0.42; assert.ok(s.x * w + half < w + 2, `${w}: foe ${i} ${big}`); assert.ok(s.x * w - half > right - 12, `${w}: foe ${i} ${big} is among the cats`); }
  }
});
test('nobody in a row hides behind another', () => {
  for (const row of [0, 1] as const) for (const n of [2, 3]) for (let i = 1; i < n; i++) { const a = catSpot(row, i - 1, n), b = catSpot(row, i, n); assert.ok(Math.hypot((a.x - b.x) * 384, (a.y - b.y) * 273) > 28); }
});
test('numbers and times read well', () => {
  assert.equal(short(999), '999'); assert.equal(short(12300), '12.3K'); assert.match(short(4.32e9), /^4\.32B$/); assert.ok(short(1e60).length < 9); assert.ok(!/NaN|undefined/.test(short(0) + short(1e33) + short(5e20)));
  assert.equal(span(9 * 3600), '9 hours'); assert.match(span(60), /1 minute$/);
});
