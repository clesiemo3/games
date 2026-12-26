import test from 'node:test';
import assert from 'node:assert/strict';
import { FREE, clone, encore, findGroups, legal, moves, newGame, poke, revive, solid, stir, swap, won, type Spec, type State } from '../src/rules.ts';
import { DAILY_MOVES, ENDLESS, LEVELS, daily, levelSeed, starsFor } from '../src/levels.ts';
import { careless } from '../src/players.ts';

/** A board from text: digits are pieces, - no floor, # blocker, i item. */
function board(rows: string[], special: Record<number, 'row' | 'col' | 'puff' | 'wild'> = {}): State {
  const s = newGame({ map: rows.map(r => '.'.repeat(r.length)), kinds: [0, 1, 2, 3, 4, 5], moves: 20, goals: [] }, 1);
  const cells = [...rows.join('')]; s.nextId = 1; s.goals = [];
  cells.forEach((c, i) => {
    s.floor[i] = c === '-' ? 0 : 1; s.block[i] = c === '#' ? 1 : 0; s.lock[i] = 0; s.cover[i] = 0;
    s.pieces[i] = c === '-' || c === '#' ? null : c === 'i' ? { id: s.nextId++, k: -1, item: true } : special[i] === 'wild' ? { id: s.nextId++, k: -1, s: 'wild' } : { id: s.nextId++, k: +c, ...(special[i] ? { s: special[i] } : {}) };
  });
  return s;
}
const firstClear = (steps: ReturnType<typeof swap>) => { const c = steps!.find(q => q.t === 'clear'); assert.ok(c?.t === 'clear'); return c; };
function healthy(s: State, where: string) {
  assert.equal(findGroups(s).length, 0, `${where}: left a match standing`);
  assert.ok(moves(s).length > 0, `${where}: no legal move`);
  const ids = s.pieces.flatMap(p => p ? [p.id] : []); assert.equal(new Set(ids).size, ids.length, `${where}: a piece twice`);
  s.pieces.forEach((p, i) => { if (p) assert.ok(s.floor[i] && !solid(s, i), `${where}: a piece where there is no room`); });
  assert.ok(revive(JSON.parse(JSON.stringify(s))), `${where}: cannot be saved and opened again`);
}

test('swaps: only neighbours, only when something happens, never when tied', () => {
  const s = board(['0120', '1034', '2345', '3451']);
  assert.ok(!legal(s, 0, 1)); assert.equal(swap(s, 0, 1), null); assert.equal(s.moves, 20);
  const t = board(['0012', '3405', '1523', '2341']);
  assert.ok(legal(t, 2, 6)); assert.ok(!legal(t, 0, 2)); assert.ok(!legal(t, 3, 4), 'the end of one row is not beside the start of the next');
  t.lock[6] = 1; assert.ok(!legal(t, 2, 6)); t.lock[6] = 0;
  assert.ok(swap(t, 2, 6)); assert.equal(t.moves, 19);
});
test('four, five and corner shapes make the right special piece where the player moved', () => {
  const four = board(['00100', '23045', '34512', '45123', '51234']); let c = firstClear(swap(four, 2, 7));
  assert.deepEqual(c.made.map(m => [m.i, m.p.s]), [[2, 'wild']]);
  const line = board(['0010', '2304', '3451', '4512']); c = firstClear(swap(line, 2, 6)); assert.deepEqual(c.made.map(m => [m.i, m.p.s]), [[2, 'row']]);
  const up = board(['0234', '0345', '1023', '0451']); c = firstClear(swap(up, 8, 9)); assert.deepEqual(c.made.map(m => [m.i, m.p.s]), [[8, 'col']]);
  c = firstClear(swap(board(['12034', '23045', '00500', '45023', '51234']), 12, 17));
  assert.equal(c.made[0].p.s, 'wild', 'five across wins over the corner');
  c = firstClear(swap(board(['12034', '23045', '00512', '45023', '51234']), 12, 17)); assert.deepEqual(c.made.map(m => [m.i, m.p.s]), [[12, 'puff']]);
});
test('special pieces and pairs clear what they promise', () => {
  const rows = ['012345', '123450', '234501', '345012', '450123', '501234'];
  const gone = (sp: Record<number, any>, a: number, b: number) => new Set(firstClear(swap(board(rows, sp), a, b)).gone.map(g => g.i));
  let g = gone({ 14: 'row', 15: 'col' }, 14, 15); for (let n = 0; n < 6; n++) assert.ok(g.has(12 + n) && g.has(n * 6 + 3)); assert.equal(g.size, 11);
  g = gone({ 14: 'row', 15: 'puff' }, 14, 15); assert.equal(g.size, 27, 'three rows and three columns');
  assert.ok(gone({ 14: 'puff', 15: 'puff' }, 14, 15).size >= 25);
  assert.equal(gone({ 14: 'wild', 15: 'wild' }, 14, 15).size, 36);
  const b = board(rows, { 14: 'wild' }), k = b.pieces[15]!.k; const all = b.pieces.filter(p => p?.k === k).length;
  assert.equal(firstClear(swap(b, 14, 15)).gone.length, all + 1);
});
test('blockers, ties, covers and items', () => {
  const s = board(['0012', '3#05', '1523', '2341']); s.cover[0] = 1; s.goals = [{ t: 'block', n: 1, have: 0 }, { t: 'cover', n: 1, have: 0 }];
  const c = firstClear(swap(s, 2, 6)); assert.equal(c.blocks.length, 1); assert.equal(c.covers.length, 1); assert.ok(won(s));
  const t = board(['0012', '3405', '1523', '2341']); t.lock[0] = 1; const id = t.pieces[0]!.id;
  assert.equal(firstClear(swap(t, 2, 6)).locks.length, 1); assert.ok(t.pieces.some(p => p?.id === id), 'the tied piece is freed, not cleared');
  const u = board(['3452', '4i23', '1034', '1200']); u.pieces[13] = { id: 90, k: 5 }; u.nextId = 91; u.goals = [{ t: 'item', n: 1, have: 0 }];
  assert.equal(poke(u, 5), null, 'an item cannot be popped'); poke(u, 13); poke(u, u.pieces.findIndex(p => p?.item) + 4); assert.ok(won(u));
});
test('every level starts fair: right shape, no ready match, a legal move, and the promised lesson', () => {
  LEVELS.forEach((l, n) => { for (let i = 0; i < 40; i++) { const s = newGame(l, levelSeed(n + 1, i)); healthy(s, `level ${n + 1}`); assert.ok(l.map.every(r => r.length === 8) && l.map.length <= 8); assert.ok(s.goals.every(g => g.n > 0 && g.have === 0)); if (l.needs) assert.ok(moves(s).some(([a, b]) => firstClear(swap(clone(s), a, b)).made.length), `level ${n + 1} teaches a special piece`); } });
});
test('long careless play never jams, on every level, endless and 60 daily boards', () => {
  let r = 7; const random = () => (r = r * 48271 % 2147483647) / 2147483647;
  const boards: [string, Spec, number, number][] = [...LEVELS.map((l, n) => [`level ${n + 1}`, { ...l, moves: FREE }, n, 60] as [string, Spec, number, number]), ['endless', ENDLESS, 5, 1500]];
  for (let d = 0; d < 60; d++) { const day = new Date(Date.UTC(2027, 0, 1 + d)).toISOString().slice(0, 10), q = daily(day); boards.push([day, q.spec, q.seed, DAILY_MOVES]); }
  for (const [name, spec, seed, turns] of boards) {
    const s = newGame(spec, seed);
    for (let t = 0; t < turns; t++) { const steps = swap(s, ...careless(s, random)!); assert.ok(steps); healthy(s, `${name} turn ${t}`); if (t % 25 === 9) { stir(s); healthy(s, name + ' stirred'); } }
    if (spec.map.join('').includes('i')) assert.ok(s.pieces.filter(p => p?.item).length + s.itemsLeft + s.goals.find(g => g.t === 'item')!.have === s.goals.find(g => g.t === 'item')!.n, 'items never vanish');
    assert.ok(!s.pieces.some((p, i) => !p && s.floor[i] && !s.block[i]) || /#|1|2|3|l|L|Q|R|S|B/.test(spec.map.join('')), 'no gaps on open boards');
  }
});
test('same seed and same swaps give the same game, and daily boards differ by day', () => {
  const a = newGame(LEVELS[8], 42), b = newGame(LEVELS[8], 42); let n = 0; const random = () => (n = (n + 0.37) % 1);
  for (let i = 0; i < 15; i++) { const m = careless(a, random)!; swap(a, ...m); swap(b, ...m); } assert.deepEqual(a, b);
  assert.deepEqual(daily('2027-01-05'), daily('2027-01-05')); assert.notDeepEqual(daily('2027-01-05'), daily('2027-01-06'));
});
test('the ending show always finishes, and stars follow the moves left', () => {
  for (let i = 0; i < LEVELS.length; i++) { const s = newGame(LEVELS[i], i); for (const g of s.goals) g.have = g.n; encore(s); assert.equal(s.moves, 0); assert.equal(findGroups(s).length, 0); }
  for (const l of LEVELS) { assert.ok(l.stars[0] < l.stars[1] && l.stars[1] < l.moves); assert.equal(starsFor(l, 0), 1); assert.equal(starsFor(l, l.stars[1]), 3); }
});

test('an order box opens for its own kind beside it, or for any blast, and not for other kinds', () => {
  const s = board(['0012', '3#05', '1523', '2341']); s.block[5] = 0; s.crate = s.block.map((_, i) => i === 5 ? 2 : 0); s.goals = [{ t: 'order', n: 1, have: 0 }];
  assert.equal(firstClear(swap(clone(s), 2, 6)).marks.length, 0, 'wants kind 1, a line of 0 went by');
  s.crate[5] = 1; assert.equal(firstClear(swap(s, 2, 6)).marks.length, 1); assert.ok(won(s));
  const t = board(['0123', '1#34', '2301', '3012']); t.block[5] = 0; t.crate = t.block.map((_, i) => i === 5 ? 6 : 0); poke(t, 5); assert.equal(t.crate[5], 0);
});
test('a bell rings on the third knock, clears its row and column, and fills again', () => {
  const s = board(['0123', '1#34', '2301', '3012']); s.block[5] = 0; s.bell = s.block.map((_, i) => i === 5 ? 1 : 0); s.goals = [{ t: 'ring', n: 1, have: 0 }];
  const knock = () => firstClear(poke(s, 5)).marks[0]!.left, kept = () => { s.bell![5] = seen; };
  let seen = 1; for (const n of [2, 3, 1]) { kept(); seen = knock(); assert.equal(seen, n); } // set back each time: falling pieces can knock too
  assert.ok(won(s)); healthy(s, 'after the bell');
});
test('the moving shelf slides after a move, visitors hop next door, place settings want their own kind', () => {
  const shelf = newGame(LEVELS[44], 3), m = moves(shelf)[0]!; const steps = swap(shelf, ...m)!; assert.ok(steps.some(q => q.t === 'belt')); healthy(shelf, 'shelf');
  const visit = newGame(LEVELS[59], 3), here = visit.guest!.slice(), hop = swap(visit, ...moves(visit)[0]!)!.find(q => q.t === 'hop');
  assert.ok(hop?.t === 'hop' && hop.moves.length > 0); for (const h of hop.moves) assert.equal(Math.abs(h.from % 8 - h.to % 8) + Math.abs(Math.floor(h.from / 8) - Math.floor(h.to / 8)), 1);
  assert.equal(visit.guest!.filter(Boolean).length + visit.goals[0]!.have, here.filter(Boolean).length, 'no visitor vanishes uncounted');
  const s = board(['0012', '3405', '1523', '2341']); s.spot = s.block.map((_, i) => i === 1 ? 1 : i === 0 ? 2 : 0); s.goals = [{ t: 'spot', n: 2, have: 0 }];
  swap(s, 2, 6); assert.equal(s.spot[1], 0); assert.equal(s.spot[0], 2, 'the wrong kind leaves it'); assert.equal(s.goals[0]!.have, 1);
});
test('damage to the newer parts of a saved board is noticed', () => {
  for (const n of [30, 44, 59, 74, 89]) { const s = newGame(LEVELS[n], 1); assert.deepEqual(revive(JSON.parse(JSON.stringify(s))), s); for (const hurt of [{ crate: [1] }, { bell: 'x' }, { guest: [9] }, { spot: {} }, { belt: [2] }]) assert.equal(revive({ ...s, ...hurt }), null, `${n} ${JSON.stringify(hurt)}`); }
});
