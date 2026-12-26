import test from 'node:test'; import assert from 'node:assert/strict'; import { createHash } from 'node:crypto';
import { COUCHES } from '../src/couches.ts'; import { able, begin, body, dogBody, ease, gapAt, lane, leave, look, lying, pack, route, rng, solve, stuck, unpack, type Level, type Way } from '../src/logic.ts';
import { daily, endless, type Hard } from '../src/make.ts';
const HARDS: Hard[] = ['easy', 'medium', 'hard'], hash = (t: string[]) => createHash('sha256').update(t.join()).digest('hex').slice(0, 12); // couches are whole numbers only
const make = (l: Partial<Level>): Level => ({ w: 5, h: 5, cushions: 5, gaps: null, turn: false, cats: [], dogs: [], order: [], ...l });
/** Follows the stored way out by the real rules, and checks that nobody overlaps on the way. */
function proof(l: Level, name: string) {
  let here = begin(l); const count = [0, 0, 0, 0, 0]; assert.equal(l.order.length, l.cats.length, name); for (const c of l.cats) count[c.kind]++; assert.ok(count.every(n => n % 3 === 0), name);
  for (const id of l.order) {
    const all = [...here.cats.flatMap(body), ...lying(l, here).flatMap(dogBody)]; assert.equal(new Set(all.map(String)).size, all.length, `${name}: overlap`); assert.ok(all.every(([x, y]) => x >= 0 && y >= 0 && x < l.w && y < l.h), name);
    assert.equal(stuck(l, here), '', name); const c = here.cats.find(o => o.id === id)!, see = look(l, here, c), mine = body(c).map(String); assert.ok(see.clear, `${name}: cat ${id}`);
    see.cells.forEach((q, i) => { const k = mine.indexOf(String(q)); assert.ok(k < 0 || i + k >= c.len - 1, `${name}: over itself`); }); here = leave(l, here, c);
  }
  assert.deepEqual([here.cats.length, here.seats.length], [0, 0], name);
}
test('90 numbered couches: all different, each with a way out by the real rules and by a search, and none changed', () => {
  assert.equal(COUCHES.length, 90); assert.equal(new Set(COUCHES).size, 90);
  COUCHES.forEach((t, i) => { const l = unpack(t); assert.equal(pack(l), t); proof(l, `couch ${i + 1}`); const way = solve(l, begin(l), 1e6); assert.ok(way, `search ${i + 1}`); proof({ ...l, order: way }, `searched ${i + 1}`); });
  assert.equal(hash(COUCHES), '0915ca13e471');
});
test('new things come one at a time, and it gets harder', () => {
  const first = (f: (l: Level) => boolean) => COUCHES.findIndex(t => f(unpack(t))) + 1; assert.deepEqual([first(l => !!l.gaps), first(l => l.turn), first(l => l.turn && l.gaps!.length === 1), first(l => l.cats.some(c => c.nap)), first(l => l.dogs.length > 0), first(l => l.cats.some(c => !!c.kit))], [16, 31, 35, 46, 61, 76]);
  const e = COUCHES.map(t => ease(unpack(t), 100)), part = (a: number) => e.slice(a, a + 15).reduce((x, y) => x + y, 0) / 15, rooms = [0, 15, 30, 45, 60, 75].map(part); console.log('ease by room', rooms.map(n => n.toFixed(2)).join(' ')); for (let i = 1; i < 6; i++) assert.ok(rooms[i] < rooms[i - 1]);
});
test('endless and daily couches can be emptied, and a number keeps its couch', () => {
  for (const h of HARDS) { let slow = 0; const all = Array.from({ length: 60 }, (_, i) => { const t = performance.now(), l = endless(h, i + 1); slow = Math.max(slow, performance.now() - t); proof(l, `${h} ${i + 1}`); return l; }); console.log(h, 'cats', (all.reduce((n, l) => n + l.cats.length, 0) / 60).toFixed(1), 'ease', (all.reduce((n, l) => n + ease(l, 60), 0) / 60).toFixed(2), 'slowest', slow.toFixed(0), 'ms'); }
  for (let d = 1; d <= 28; d++) for (const m of ['01', '07']) proof(daily(`2027-${m}-${String(d).padStart(2, '0')}`), `day ${m} ${d}`);
  assert.equal(hash([...HARDS.flatMap(h => [1, 7, 12, 25].map(n => pack(endless(h, n)))), pack(daily('2027-01-01')), pack(daily('2027-06-30'))]), 'bbc7bedd6bed');
});
test('edges: gaps, doors and the way along the wall', () => {
  const g = { w: 5, h: 5, gaps: [12], turn: false }; assert.ok(route(g, 1, 2, 1)); assert.equal(route(g, 1, 1, 1), null); assert.deepEqual([gapAt(12).x(5), gapAt(12).y(5)], [4, 2]);
  const t = { w: 5, h: 5, gaps: [12], turn: true }, r = route(t, 2, 1, 0)!; assert.deepEqual(r.cells, [[2, 0], [3, 0], [4, 0], [4, 1], [4, 2]]); assert.equal(r.side, 1);
  assert.equal(route(t, 0, 0, 3), null, 'not back over itself'); for (const q of lane(t)) if (q.x === 4 && !q.door) assert.equal(q.way, q.y < 2 ? 2 : 0);
});
test('sleepers wake, dogs get up, kittens turn, and a move leaves the state before it alone', () => {
  const l = make({ cats: [{ id: 0, x: 1, y: 0, len: 2, way: 1, kind: 0 }, { id: 1, x: 1, y: 1, len: 2, way: 1, kind: 0, nap: true }, { id: 2, x: 3, y: 4, len: 1, way: 0, kind: 0, kit: true }], dogs: [{ x: 3, y: 1, flat: false, who: 0, n: 2 }] }), a = begin(l), before = JSON.stringify(a);
  assert.deepEqual(able(l, a).map(c => c.id), [0]); const b = leave(l, a, a.cats[0]); assert.equal(b.cats[0].nap, false); assert.equal(b.cats[1].way, 1 as Way); assert.equal(look(l, b, b.cats[0]).hit, l.dogs[0]); const c = leave(l, b, b.cats[1]); assert.equal(lying(l, c).length, 0); assert.ok(leave(l, c, c.cats[0]).three); assert.equal(JSON.stringify(a), before);
});
test('hints are quick, and "Standing room only" is possible', () => {
  let worst = 0, unsure = 0, light = 0; for (let n = 45; n < 90; n++) { const l = unpack(COUCHES[n]), r = rng(n); let here = begin(l); for (let k = 0; k < 6 && !stuck(l, here); k++) { const f = able(l, here); here = leave(l, here, f[Math.floor(r() * f.length)]); const t = performance.now(), way = solve(l, here); worst = Math.max(worst, performance.now() - t); if (way === undefined) unsure++; } }
  for (const t of COUCHES) { const l = unpack(t); if (l.cats.length >= 12 && solve({ ...l, cushions: 4 }, begin(l), 20000)) light++; } console.log('slowest hint', worst.toFixed(0), 'ms, unsure', unsure, 'light couches', light); assert.ok(worst < 1500 && light >= 5);
});
