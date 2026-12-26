// Cats on a couch. A tapped cat walks the way its head points, if its whole way out is clear, and sits on a cushion.
// Three alike go off to dinner. With every cushion taken, or nobody able to leave, Undo is the way back.
// Edges: `gaps` null means every edge is open. Otherwise only the gaps are, and with `turn` a cat that comes to the wall follows it to the nearest door.
export type Way = 0 | 1 | 2 | 3; // up, right, down, left
/** x, y is the head. `nap`: asleep until somebody touching it leaves. `kit`: one square, turns a quarter to the right whenever another cat leaves. */
export type Cat = { id: number; x: number; y: number; len: number; way: Way; kind: number; nap?: boolean; kit?: boolean };
/** Lies on two squares until `n` cats have left the couch. */
export type Dog = { x: number; y: number; flat: boolean; who: number; n: number };
export type Level = { w: number; h: number; cushions: number; gaps: number[] | null; turn: boolean; cats: Cat[]; dogs: Dog[]; order: number[] };
export type Here = { cats: Cat[]; seats: number[]; gone: number };
export type Spot = [x: number, y: number];
export const STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export const begin = (l: Level): Here => ({ cats: l.cats, seats: [], gone: 0 });
export const body = (c: Pick<Cat, 'x' | 'y' | 'len' | 'way'>): Spot[] => Array.from({ length: c.len }, (_, k) => [c.x - STEP[c.way][0] * k, c.y - STEP[c.way][1] * k]);
export const dogBody = (d: Dog): Spot[] => [[d.x, d.y], d.flat ? [d.x + 1, d.y] : [d.x, d.y + 1]];
export function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

type Frame = Pick<Level, 'w' | 'h' | 'gaps' | 'turn'>;
/** A gap is its side (as a way) times 10, plus how far along that side it is. */
export const gapAt = (g: number): { side: Way; x: (w: number) => number; y: (h: number) => number } => { const side = Math.floor(g / 10) as Way, at = g % 10; return { side, x: w => (side === 1 ? w - 1 : side === 3 ? 0 : at), y: h => (side === 2 ? h - 1 : side === 0 ? 0 : at) }; };
/** The squares along the wall, clockwise, each with the way its stitched arrow points: to the nearest door. */
export function lane(l: Frame): { x: number; y: number; way: Way; door: boolean }[] {
  const ring: { x: number; y: number }[] = [];
  for (let x = 0; x < l.w; x++) ring.push({ x, y: 0 }); for (let y = 1; y < l.h; y++) ring.push({ x: l.w - 1, y }); for (let x = l.w - 2; x >= 0; x--) ring.push({ x, y: l.h - 1 }); for (let y = l.h - 2; y > 0; y--) ring.push({ x: 0, y });
  const n = ring.length, doors = (l.gaps ?? []).map(g => { const d = gapAt(g); return { side: d.side, i: ring.findIndex(r => r.x === d.x(l.w) && r.y === d.y(l.h)) }; });
  return ring.map((r, i) => {
    const own = doors.find(d => d.i === i); if (own) return { ...r, way: own.side, door: true };
    const on = Math.min(...doors.map(d => (d.i - i + n) % n)), back = Math.min(...doors.map(d => (i - d.i + n) % n)), to = ring[(i + (on <= back ? 1 : n - 1)) % n];
    return { ...r, way: STEP.findIndex(([x, y]) => r.x + x === to.x && r.y + y === to.y) as Way, door: false };
  });
}
type Route = { cells: Spot[]; side: Way } | null;
const lanes = new WeakMap<Frame, Map<number, { way: Way; door: boolean }>>(), known = new WeakMap<Frame, Map<number, Route>>();
/** The squares a cat crosses after its head's own, and the side it leaves by. Null: there is a wall, and no way on from it. */
export function route(l: Frame, x: number, y: number, way: Way): Route {
  let memo = known.get(l); if (!memo) known.set(l, memo = new Map()); const key = (y * 10 + x) * 4 + way; if (memo.has(key)) return memo.get(key)!;
  const found = walk(l, x, y, way); memo.set(key, found); return found;
}
function walk(l: Frame, x: number, y: number, way: Way): Route {
  const cells: Spot[] = [], [dx, dy] = STEP[way];
  if (!l.turn) { for (;;) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= l.w || ny >= l.h) return !l.gaps || l.gaps.includes(way * 10 + (way % 2 ? y : x)) ? { cells, side: way } : null; cells.push([x = nx, y = ny]); } }
  let ring = lanes.get(l); if (!ring) lanes.set(l, ring = new Map(lane(l).map(r => [r.y * 10 + r.x, r])));
  for (;;) {
    const nx = x + dx, ny = y + dy, wall = nx < 0 || ny < 0 || nx >= l.w || ny >= l.h, along = dx ? y === 0 || y === l.h - 1 : x === 0 || x === l.w - 1;
    if (wall || along) { const r = ring.get(y * 10 + x)!; if (!wall && !r.door && r.way !== way) return null; break; } // never against the arrows
    cells.push([x = nx, y = ny]);
  }
  // Nobody turns on their heel: not in a corner reached along the wall, and not back over their own body.
  let [px, py] = [x - dx, y - dy];
  for (;;) { const r = ring.get(y * 10 + x)!; if (r.door) return { cells, side: r.way }; const [sx, sy] = STEP[r.way]; if (px === x + sx && py === y + sy) return null; [px, py] = [x, y]; cells.push([x += sx, y += sy]); }
}
export const lying = (l: Level, here: Here) => l.dogs.filter(d => d.n > here.gone);
/** Who lies on each square: a cat, a dog, or nobody. */
function floor(l: Level, here: Here) { const at: (Cat | Dog | undefined)[] = new Array(l.w * l.h); for (const c of here.cats) { const [dx, dy] = STEP[c.way]; for (let k = 0; k < c.len; k++) at[(c.y - dy * k) * l.w + c.x - dx * k] = c; } for (const d of l.dogs) if (d.n > here.gone) for (const [x, y] of dogBody(d)) at[y * l.w + x] = d; return at; }
export type Look = { free: number; cells: Spot[]; side: Way; hit: Cat | Dog | null; wall: boolean; clear: boolean };
export function look(l: Level, here: Here, c: Cat, at = floor(l, here)): Look {
  const r = route(l, c.x, c.y, c.way); if (!r) { const cells: Spot[] = []; for (let x = c.x + STEP[c.way][0], y = c.y + STEP[c.way][1]; x >= 0 && y >= 0 && x < l.w && y < l.h && !at[y * l.w + x]; x += STEP[c.way][0], y += STEP[c.way][1]) cells.push([x, y]); return { free: cells.length, cells, side: c.way, hit: null, wall: true, clear: false }; }
  for (let i = 0; i < r.cells.length; i++) { const o = at[r.cells[i][1] * l.w + r.cells[i][0]]; if (o && o !== c) return { free: i, cells: r.cells, side: r.side, hit: o, wall: false, clear: false }; }
  return { free: r.cells.length, cells: r.cells, side: r.side, hit: null, wall: false, clear: !c.nap };
}
export function able(l: Level, here: Here): Cat[] { const at = floor(l, here); return here.cats.filter(c => !c.nap && look(l, here, c, at).clear); }
const near = (a: Spot[], b: Spot[]) => a.some(([x, y]) => b.some(([u, v]) => Math.abs(x - u) + Math.abs(y - v) === 1));
/** Sits a cat of this kind down. True if that made three, who leave. */
export function sit(seats: number[], kind: number) { seats.push(kind); if (seats.filter(k => k === kind).length < 3) return false; for (let i = seats.length - 1; i >= 0; i--) if (seats[i] === kind) seats.splice(i, 1); return true; }
/** The couch after this cat has left. Does not check that it can. */
export function leave(l: Level, here: Here, c: Cat): Here & { three: boolean } {
  const gone = here.gone + 1, left = [body(c), ...l.dogs.filter(d => d.n === gone).map(dogBody)], seats = [...here.seats], three = sit(seats, c.kind);
  return { gone, seats, three, cats: here.cats.filter(o => o !== c).map(o => (o.kit ? { ...o, way: ((o.way + 1) % 4) as Way } : o.nap && left.some(b => near(b, body(o))) ? { ...o, nap: false } : o)) };
}
export const stuck = (l: Level, here: Here): '' | 'full' | 'shut' => (here.seats.length >= l.cushions ? 'full' : here.cats.length && !able(l, here).length ? 'shut' : '');
/** Seat count of a colour, for choosing well. */
const waiting = (here: Here, c: Cat) => here.seats.filter(k => k === c.kind).length;
/** A real search from here: the cats in an order that empties the couch, null if there is none, undefined if `most` looks were not enough.
 *  What is left decides everything else (who woke, which way kittens face, who waits), so each set of cats is looked at once. */
export function solve(l: Level, from: Here, most = 60000): number[] | null | undefined {
  const dead = new Set<number>(), path: number[] = []; let looks = 0;
  const go = (here: Here): boolean => {
    if (!here.cats.length) return here.seats.length === 0; if (here.seats.length >= l.cushions) return false;
    const key = here.cats.reduce((n, c) => n + 2 ** c.id, 0); if (dead.has(key) || ++looks > most) return false;
    for (const c of able(l, here).sort((a, b) => waiting(here, b) - waiting(here, a))) { path.push(c.id); if (go(leave(l, here, c))) return true; path.pop(); if (looks > most) return false; }
    dead.add(key); return false;
  };
  return go(from) ? path : looks > most ? undefined : null;
}
/** How often a sensible but short-sighted player empties it: finishes a three if possible, else joins a colour already waiting, else takes anyone. */
export function ease(l: Level, tries = 200): number {
  let won = 0; const r = rng(7);
  for (let t = 0; t < tries; t++) { let here = begin(l);
    while (here.cats.length && here.seats.length < l.cushions) { const free = able(l, here); if (!free.length) break; const top = Math.max(...free.map(c => waiting(here, c))), pick = free.filter(c => waiting(here, c) === top); here = leave(l, here, pick[Math.floor(r() * pick.length)]); }
    if (!here.cats.length) won++; }
  return won / tries;
}
/** Couches as text, so that the numbered ones stay the same whatever happens to the maker. */
export const pack = (l: Level) => [`${l.w}${l.h}${l.cushions}${l.turn ? 't' : l.gaps ? 'g' : 'o'}`, (l.gaps ?? []).join('.'), l.cats.map(c => `${c.x}${c.y}${c.len}${c.way}${c.kind}${c.kit ? 'k' : c.nap ? 'n' : '-'}`).join(''), l.dogs.map(d => `${d.x}${d.y}${d.flat ? 1 : 0}${d.who}${d.n}`).join('.'), l.order.map(n => n.toString(36)).join('')].join('|');
export function unpack(text: string): Level {
  const [a, g, c, d, o] = text.split('|');
  return { w: +a[0], h: +a[1], cushions: +a[2], turn: a[3] === 't', gaps: a[3] === 'o' ? null : g.split('.').map(Number), cats: (c.match(/.{6}/g) ?? []).map((q, id) => ({ id, x: +q[0], y: +q[1], len: +q[2], way: +q[3] as Way, kind: +q[4], ...(q[5] === 'k' ? { kit: true } : q[5] === 'n' ? { nap: true } : {}) })), dogs: d ? d.split('.').map(q => ({ x: +q[0], y: +q[1], flat: q[2] === '1', who: +q[3], n: +q.slice(4) })) : [], order: [...o].map(q => parseInt(q, 36)) };
}
