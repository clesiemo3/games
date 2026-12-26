import test from 'node:test';
import assert from 'node:assert/strict';
import { BOOK, COUNT, IDS, get, numberOf, tough } from '../src/book.ts';
import { daily } from '../src/daily.ts';
import { cellsOf, clue, crossed, deduce, ease, nudge, person, reason } from '../src/logic.ts';
import { SAMPLERS, THREAD } from '../src/pictures.ts';
import { ORDER } from '../src/tuned.ts';
import { LESSON } from '../src/words.ts';
const solve = (p: Parameters<typeof reason>[0] & { on: number[] }) => reason(p, p.on.map(() => -1));
test('every picture can be worked out one line at a time, with no square given, and tuned.ts is up to date', () => {
  assert.equal(new Set(IDS).size, COUNT); assert.equal(COUNT, SAMPLERS.reduce((n, s) => n + s.pictures.length, 0)); assert.equal(BOOK.length, 9);
  for (const s of BOOK) for (const [id, rounds, hard] of ORDER[s.id]) {
    const p = get(id)!, r = solve(p); assert.deepEqual(r.g, p.on, id); assert.deepEqual([r.rounds, person(p).effort], [rounds, hard], `${id}: run npm run measure`);
    assert.ok(p.w >= 5 && p.w <= 15 && p.h >= 5 && p.h <= 15); assert.ok(p.rows.every(x => x.length <= 6), `${id}: too many numbers for a phone`); assert.ok(p.on.every((v, i) => !v || p.paint[i]), id); assert.ok(p.name.length <= 34, p.name);
  }
  for (const s of SAMPLERS) for (const a of s.pictures) { assert.match(a.id, /^[a-z]{1,20}$/); assert.ok(a.art.every(r => r.length === a.art[0].length && [...r].every(c => c === '.' || THREAD[c.toUpperCase()])), a.id); }
});
test('from the toy shelf on, it climbs inside a sampler and from one sampler to the next', () => {
  const mid = (id: string) => ORDER[id].map(o => o[2]).sort((a, b) => a - b)[ORDER[id].length >> 1], late = BOOK.slice(4);
  for (const s of late) { const l = ORDER[s.id].map(o => o[2]); assert.deepEqual(l, [...l].sort((a, b) => a - b), s.id); assert.ok(l.at(-1)! > l[0] * 2, s.id); }
  for (let i = 1; i < late.length; i++) assert.ok(mid(late[i].id) > mid(late[i - 1].id) && ORDER[late[i].id][0][2] > ORDER[late[i - 1].id][0][2], late[i].id);
  assert.ok(Math.max(...BOOK.slice(0, 4).map(s => mid(s.id))) < mid('toys')); const hard = IDS.filter(tough); assert.ok(hard.length >= 3 && hard.length <= 6 && hard.every(id => BOOK[8].ids.includes(id))); assert.equal(numberOf('heart'), 1);
});
test('a line is as easy as it looks', () => {
  const l = (t: string) => [...t].map(c => (c === '#' ? 1 : c === 'x' ? 0 : -1)), e = (t: string, r: number[]) => ease(l(t), r, deduce(l(t), r)!);
  assert.equal(e('.....', [3, 1]), 0); assert.equal(e('.##..', [2]), 0); assert.equal(e('.....', [4]), 1); assert.equal(e('x....', [3]), 1); assert.equal(e('.#...', [1, 1]), 2);
});
test('the lesson finishes its picture, and every step in it can be worked out', () => {
  const p = get('heart')!, g = p.on.map(() => -1);
  for (const l of LESSON) { const at = cellsOf(p, l.line), next = deduce(at.map(i => g[i]), l.line < p.h ? p.rows[l.line] : p.cols[l.line - p.h])!; for (const i of l.cells) { assert.equal(next[at.indexOf(i)], l.tool === 1 ? 1 : 0, l.say); g[i] = l.tool === 1 ? 1 : 0; }
    for (let y = 0; y < 5; y++) if (`${clue(cellsOf(p, y).map(i => g[i]))}` === `${p.rows[y]}`) for (const i of cellsOf(p, y)) if (g[i] < 0) g[i] = 0; } // a row with all its stitches
  assert.deepEqual(g.map(v => (v === 1 ? 1 : 0)), p.on);
});
test('Show me always finds a line, all the way through the hardest picture', () => {
  const p = get(Object.values(ORDER).flat().sort((a, b) => b[2] - a[2])[0][0])!, g = p.on.map(() => -1); let steps = 0;
  while (g.some((v, i) => v !== 1 && p.on[i])) { const n = nudge(p, g); assert.ok(n && steps++ < 300); for (const i of n.cells) g[i] = p.on[i]; }
});
test('numbers are crossed off one by one, only when it is clear which one it is', () => {
  const l = (t: string) => [...t].map(c => (c === '#' ? 1 : c === 'x' ? 0 : -1));
  assert.deepEqual(crossed(l('###.......'), [3, 1, 2]), [true, false, false]); assert.deepEqual(crossed(l('.......##.'), [3, 1, 2]), [false, false, true]);
  assert.deepEqual(crossed(l('....#.....'), [1, 1, 1]), [false, false, false]); assert.deepEqual(crossed(l('#.........'), [1, 1, 1]), [true, false, false]); assert.deepEqual(crossed(l('##.#......'), [2, 1]), [true, true]); assert.deepEqual(crossed(l('..........'), []), []);
  assert.deepEqual(clue([1, 1, 0, 1, 0]), [2, 1]);
});
test('the daily square is the same for everybody, never needs a guess, and always turns up', () => {
  const seen = new Set<string>(), print = (d: string) => { let h = 7; for (const v of daily(d).on) h = (h * 31 + v) % 1000003; return h; }; // whole numbers only: the same on every computer
  for (let i = 0; i < 800; i++) { const d = new Date(Date.UTC(2026, 11, 20 + i)).toISOString().slice(0, 10), p = daily(d), r = solve(p); assert.deepEqual(r.g, p.on, d); assert.ok(p.rows.every(x => x.length <= 6)); seen.add(p.on.join('')); }
  assert.ok(seen.size > 780, `${seen.size} different`); assert.equal(daily('2026-12-27').w, 15); assert.equal(daily('2026-12-28').w, 10);
  assert.deepEqual(['2026-12-26', '2026-12-27', '2027-02-28', '2028-02-29'].map(print), PRINTS); assert.equal(daily('2026-12-26').name, NAME);
});
const PRINTS = [811332, 337622, 535440, 740215], NAME = 'The leftover threads';
