import test from 'node:test';
import assert from 'node:assert/strict';
import { slow } from '../../scripts/slow.ts';
import { BOOK, BOOKS, CELLS, PLANT, SIZE, WALL, ahead, anywhere, newWindow, togo, fits, hourRules, newDay, put, replay, squares, things, type Game, type Piece } from '../src/logic.ts';
import { COUNT, OLD, SPECS, WALLS, build, daily, marks } from '../src/windows.ts';
import { TUNED } from '../src/tuned.ts';
import { contrast } from './colour.ts';
import { COAT, CREAM, sky } from '../src/art.ts';
import { SECOND, STEPS } from '../src/learn.ts';
import { play } from './bot.ts';
const piece = (cells: string, way: Piece['way'] = '', kind = 0): Piece => ({ cells: cells.split(' ').map(c => [+c[0], +c[1]]), way, kind });
/** An empty window with these cats in the tray. */
const bare = (...tray: Piece[]): Game => { const g = newDay(1); g.sun = [63]; g.tray = [tray[0] ?? null, tray[1] ?? null, tray[2] ?? null]; return g; };
const agree = (g: Game) => { const n = [...g.cats].flatMap(([id, c]) => squares(c, c.x, c.y).map(i => { assert.equal(g.grid[i], id); return i; })).length; assert.equal(n, g.grid.filter(v => v > 0).length); assert.ok(g.over || g.won || g.tray.some(p => p && anywhere(g, p)), 'a cat in the tray fits');
  // Written out on its own, without LINES or the rules' own idea of what is shut: a mistake there must show here.
  for (let y = 0; y < 8; y++) assert.ok([0, 1, 2, 3, 4, 5, 6, 7].some(x => !g.grid[y * 8 + x]) || [0, 1, 2, 3, 4, 5, 6, 7].every(x => g.grid[y * 8 + x] === -9), `row ${y} is full and stays`);
  for (let x = 0; x < 8; x++) assert.ok(x === g.curtain || [0, 1, 2, 3, 4, 5, 6, 7].some(y => !g.grid[y * 8 + x]) || [0, 1, 2, 3, 4, 5, 6, 7].every(y => g.grid[y * 8 + x] === -9), `column ${x} is full and stays`);
  assert.equal(g.walk.length ? g.walk.length : g.sun.length, g.sun.length, 'each patch knows its way'); assert.ok(g.sun.every(i => i >= 0 && i < CELLS && g.grid[i] !== -9), 'light falls inside the window'); };
const FOUR = '00 10 20 30';
test('a full row lets every cat in it go, whole', () => {
  const g = bare(piece(FOUR), piece('00 10 20 30 31'), piece('00')); put(g, 0, 0, 0); const d = put(g, 1, 4, 0)!; assert.equal(d.gone.length, 2); assert.equal(d.lines.length, 1); assert.ok(g.grid.every(v => !v)); agree(g);
});
test('plants, books, the curtain, static and deep sleep do what their one line says', () => {
  let g = bare(piece(FOUR), piece('00 10 20'), piece('00')); g.grid[7] = PLANT; g.grid[9] = BOOKS; put(g, 0, 0, 0); put(g, 1, 4, 0); assert.equal(g.grid[7], 0); assert.equal(g.grid[9], BOOKS);
  g = bare(piece(FOUR), piece('00 10 20'), piece('00')); g.grid[7] = BOOKS; put(g, 0, 0, 0); put(g, 1, 4, 0); assert.equal(g.grid[7], BOOK); assert.equal(things(g), 1);
  g = bare(piece('00 01 02 03'), piece('00 01 02 03'), piece('00')); g.curtain = 2; put(g, 0, 2, 0); assert.equal(put(g, 1, 2, 4)!.gone.length, 0); assert.equal(g.cats.size, 2);
  g = bare(piece('00'), piece('00', 'static'), piece('00')); put(g, 0, 3, 3); assert.equal(put(g, 1, 4, 3), null); assert.ok(put(g, 1, 4, 4)); assert.ok(put(g, 2, 5, 4), 'anybody may join her');
  g = bare(piece(FOUR, 'deep', 1), piece(FOUR), piece(FOUR)); put(g, 0, 0, 0); let d = put(g, 1, 4, 0)!; assert.deepEqual([d.gone.length, d.stirred], [1, [1]]); d = put(g, 2, 4, 0)!; assert.equal(d.gone.length, 2); assert.equal(g.cats.size, 0);
});
test('warming every patch brings the next hour', () => { const g = bare(piece(FOUR), piece(FOUR)); g.sun = [2]; put(g, 0, 0, 0); assert.equal(put(g, 1, 4, 0)!.hours, 1); assert.equal(g.hour, 2); assert.equal(g.sun.length, hourRules(2).patches); });
test('an hour never asks less than the one before, apart from the curtain', () => { for (let h = 1; h < 30; h++) { const a = hourRules(h), b = hourRules(h + 1); for (const k of ['patches', 'plants', 'books', 'static', 'deep', 'odd'] as const) assert.ok(b[k] >= a[k], `${k} at ${h}`); } });
test('window and cats always agree, a cat always fits, and moves replay to the same game', () => {
  for (let s = 1; s <= 12; s++) { let moves = ''; const g = newDay(s), h = newDay(s); play(g, 'middling', s, 200, agree); let slot = 0; // a second game by the plainest rule, written down
    while (!h.over && moves.length < 240) { outer: for (slot = 0; slot < 3; slot++) for (let i = 0; i < CELLS; i++) if (put(h, slot, i % SIZE, Math.floor(i / SIZE))) { moves += `${slot}${i % SIZE}${Math.floor(i / SIZE)}`; break outer; } }
    const again = newDay(s); assert.equal(replay(again, moves), moves); assert.deepEqual(again, h); assert.equal(replay(newDay(s), moves + '999000'), moves); }
});
/** Whole numbers only, so it is the same on every computer. */
const print = (g: Game) => { let h = 7; for (const c of JSON.stringify([g.grid, g.sun, g.curtain, g.tray.map(p => [p!.cells, p!.kind, p!.way])])) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
test('a number, a date and a seed always give the same window', () => {
  const all = [...Array.from({ length: OLD }, (_, i) => print(build(i + 1))), print(daily('2026-12-26')), print(daily('2027-02-14')), print(newDay(5))]; let sum = 0; for (const v of all) sum = Math.imul(sum ^ v, 16777619) >>> 0;
  assert.equal(new Set(all).size, all.length); assert.equal(sum, PRINT);
});
// Windows 1 to 40, the daily one and the long day have been played since December 26: this number must stay.
const PRINT = 3931879809;
test('the later windows are always the same too', () => {
  let sum = 0; for (let n = OLD + 1; n <= COUNT; n++) { const g = build(n); for (const v of [print(g), ...g.walk.flat(), ...(g.list ?? []).flatMap(p => p.cells.flat())]) sum = Math.imul(sum ^ v, 16777619) >>> 0; }
  assert.equal(sum, PRINT_LATER);
});
const PRINT_LATER = 2877692873;
test('no two windows come down to the same goal on nearly the same board', () => {
  const all = SPECS.map((s, i) => { const g = build(i + 1); return { what: s.goal.what, has: [s.more.walls?.join(), !!s.more.walk, !!s.more.list, !!s.more.heavy, s.rules.curtain].join('|'), at: g.grid.map((v, k) => (g.sun.includes(k) ? 's' : v > 0 ? 'c' : String(v))) }; });
  for (let b = OLD; b < COUNT; b++) for (let a = 0; a < b; a++) if (all[a].what === all[b].what && all[a].has === all[b].has) { const off = all[a].at.filter((v, k) => v !== all[b].at[k]).length; assert.ok(off >= 12, `windows ${a + 1} and ${b + 1}: only ${off} squares differ`); }
});
test('wood is no seat: a line through it needs only its glass', () => {
  const rules = { patches: 0, plants: 0, books: 0, curtain: false, static: 0, deep: 0, odd: 0 }, g = newWindow(1, rules, { what: 'cats', n: 9 }, [], 0, { walls: WALLS.arch });
  g.tray = [piece(FOUR), piece('00 10 20'), piece('00')]; assert.ok(!fits(g, g.tray[0]!, 0, 0)); const d = put(g, 0, 2, 0)!; assert.deepEqual([d.gone.length, d.lines.length], [1, 1]); assert.equal(g.grid.filter(v => v === WALL).length, WALLS.arch.length); assert.equal(things(g), 0); agree(g);
  const door = newWindow(1, rules, { what: 'cats', n: 9 }, [], 0, { walls: WALLS.door }); door.tray = [piece('00'), null, piece('00')]; assert.equal(put(door, 0, 0, 0)!.lines.length, 0, 'a column all of wood is no line');
});
test('light that moves goes where it says, turns back at the frame and at wood, and can be warmed', () => {
  for (let n = OLD + 1; n <= COUNT; n++) if (SPECS[n - 1].more.walk) { const g = build(n); assert.ok(g.sun.length && g.walk.length === g.sun.length); let said = ahead(g), had = g.sun.length; play(g, 'middling', n, 80, h => { if (!h.won && h.sun.length === had) assert.deepEqual(h.sun, said); had = h.sun.length; said = ahead(h); }); }
});
test('a guest list has exactly as many cats as it says, and ends', () => {
  for (let n = OLD + 1; n <= COUNT; n++) { const most = SPECS[n - 1].more.list; if (!most) continue; const g = build(n), names = [...g.tray, ...g.list!].map(p => p!.cells.length); assert.equal(names.length, most); assert.ok(marks(n)[1] <= most, `window ${n}: marks beyond the list`); play(g, 'casual', n, 300); assert.ok(g.puts <= most && (g.won || g.over)); }
});
test('at breakfast only the cats with a bowl count', () => { for (let n = 1; n <= COUNT; n++) if (SPECS[n - 1].goal.what === 'wake') { const g = build(n), many = g.cats.size; assert.equal(togo(g), many); assert.equal(many, SPECS[n - 1].asleep, `window ${n}`); play(g, 'careful', 3, 300, h => assert.equal(togo(h), [...h.cats.keys()].filter(id => id <= many).length)); } });
test('every window has its marks, and its pattern is all there', () => { assert.equal(SPECS.length, COUNT); assert.equal(TUNED.length, COUNT); assert.equal(new Set(SPECS.map(s => s.name)).size, COUNT); for (let n = 1; n <= COUNT; n++) { const [a, b] = marks(n), g = build(n); assert.ok(a >= 5 && b > a, `window ${n}`); assert.ok(!g.over && !g.won); agree(g); } });
test('dark cats show at every hour', () => { for (let h = 1; h <= 14; h++) for (const c of sky(h)) assert.ok(Math.max(contrast(COAT[3].fur, c), contrast(CREAM, c)) > 2.5, `hour ${h}`); for (const tray of ['#c9b8a4']) assert.ok(contrast(COAT[3].fur, tray) > 4); });
slow('simulated players end their days where they should', () => {
  const mid = (skill: 'casual' | 'middling' | 'careful') => { const all = Array.from({ length: 80 }, (_, s) => play(newDay(s + 1), skill, s + 1, 2000)); const h = all.map(g => g.hour).sort((a, b) => a - b), n = all.map(g => g.puts).sort((a, b) => a - b); return [h[40], n[40], h[8]]; };
  const a = mid('casual'), b = mid('middling'), c = mid('careful'); assert.ok(a[0] >= 3 && a[0] <= 6, `casual ${a}`); assert.ok(b[0] >= 5 && b[0] <= 8 && b[2] >= 4, `middling ${b}`); assert.ok(c[0] >= 10 && c[0] <= 14 && c[1] < 400, `careful ${c}`);
});
slow('every numbered window and a year of daily ones can be won', () => {
  for (let n = 1; n <= COUNT; n++) assert.ok([1, 2, 3, 4, 5, 6, 7, 8].filter(i => play(build(n), 'careful', i, 300).won).length >= 2, `window ${n}`);
  for (let d = 0; d < 365; d++) { const date = new Date(Date.UTC(2026, 11, 26 + d)).toISOString().slice(0, 10); assert.ok([1, 2, 3, 4, 5, 6].some(i => play(daily(date), 'careful', i, 300).won), date); }
});
test('the lesson can be done as it is told, and only its last board warms the sun', () => {
  const place = (g: Game, slot: number, good: (g: Game, p: Piece, x: number, y: number) => boolean) => { const p = g.tray[slot]!; for (let i = 0; i < CELLS; i++) { const x = i % SIZE, y = Math.floor(i / SIZE); if (fits(g, p, x, y) && good(g, p, x, y)) return put(g, slot, x, y)!; } throw new Error('nowhere to go'); };
  const did = STEPS.map(s => { const g = s.board(); agree(g); const d = place(g, 1, s.good); if (!g.sun.length) return [d.gone.length, d.lines.length, g.cats.size]; g.tray = [null, SECOND.cat, null]; assert.ok(!g.over && g.grid[g.sun[0]]); const e = place(g, 1, s.good); assert.ok(g.won); return [e.gone.length, e.warmed.length, g.cats.size]; });
  assert.deepEqual(did, [[0, 0, 1], [3, 1, 0], [3, 1, 2], [4, 1, 0]]);
});

test('every row and column clears when it is full, the bottom row too', async () => {
  const L = await import('../src/logic.ts');
  for (let n = 0; n < 16; n++) {
    const g = L.newDay(1), at = L.LINES[n], down = n >= 8, last = at[7];
    assert.equal(g.curtain, -1); g.grid.fill(0); g.cats.clear(); g.sun = [];
    at.slice(0, 7).forEach(i => { g.grid[i] = 100; });
    g.cats.set(100, { cells: Array.from({ length: 7 }, (_, i) => down ? [0, i] : [i, 0]), kind: 1, way: '', x: at[0] % 8, y: Math.floor(at[0] / 8), naps: 1 });
    g.tray = [{ cells: [[0, 0]], kind: 0, way: '' }, { cells: [[0, 0]], kind: 0, way: '' }, null];
    assert.ok(L.put(g, 0, last % 8, Math.floor(last / 8)));
    assert.ok(at.every(i => !g.grid[i]), `line ${n} stayed full`);
  }
});

test('after every move, in every window, day and skill, no open row or column stays full', () => {
  for (let n = 1; n <= COUNT; n++) for (const k of ['casual', 'careful'] as const) play(build(n), k, n, 300, agree);
  for (let s = 1; s <= 15; s++) for (const k of ['casual', 'middling', 'careful'] as const) play(newDay(s), k, s, 2000, agree);
  for (let d = 1; d <= 28; d++) play(daily(`2027-02-${String(d).padStart(2, '0')}`), 'middling', d, 300, agree);
});
