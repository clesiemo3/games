// The rules of the merge board. No drawing, no clock, no real randomness: the same moves always give the same game.
import { CHAINS, ORDERED, TOOLS, askable, tool, top, type Chain, type Item, type Kind } from './items.ts';
import { ASKS, CHAPTERS, PEOPLE, PRICE, TASKS, lastSquare, pay, type Want, type Who } from './story.ts';

export const W = 7, H = 7, SHELF = 100, SLOTS = 3, PARCEL = 5, MOTIF = 3;
/** A place: 0 to 48 on the board, 100 and up on the shelf. `s` 1 = under tissue (only a match frees it), 2 = covered by a dust sheet. */
export type Cell = Item & { s?: 1 | 2 };
/** A request. `id` is its number in the story, or -1 for an everyday one. */
export type Order = { id: number; who: Who; w: Want[]; key: number };
export type State = {
  v: 1; rng: number; next: number; cells: (Cell | null)[]; shelf: (Item | null)[]; wait: Omit<Item, 'i'>[];
  thimbles: number; done: string[]; orders: Order[]; asked: number[]; served: number; seen: string[]; stitches: number; moves: number;
};
export type Event = { t: 'spawn'; from: number; to: number } | { t: 'merge'; at: number; tool: boolean; fresh: boolean } | { t: 'open'; at: number }
  | { t: 'free'; at: number } | { t: 'arrive'; at: number } | { t: 'move' } | { t: 'empty'; at: number } | { t: 'full' } | { t: 'no' };

// The board at the start. Middle: free. "x2" with ~ is under tissue, others are under dust sheets until something merges beside them.
const START = `
  book7 button5 thread6 letter5 fabric6 thread5 floss7
  floss4 book4 ~thread1 ~button2 ~book1 ink3 notion4
  ~button1 . . . . . notion3
  ~thread2 . . basket1 . . ~thread2
  ink2 . . . . . ~button1
  book5 button3 ~thread2 ~book2 ~notion1 floss3 book3
  floss6 ink4 fabric3 book6 button4 fabric5 floss5`.trim().split(/\s+/);

function random(s: State) { // mulberry32, with its place kept in the save
  s.rng = (s.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export function begin(seed: number): State {
  const s: State = { v: 1, rng: seed | 0, next: 1, cells: [], shelf: Array(SLOTS).fill(null), wait: [], thimbles: 0, done: [], orders: [], asked: [], served: 0, seen: [], stitches: 0, moves: 0 };
  s.cells = START.map(word => {
    if (word === '.') return null;
    const [, tissue, k, n] = /^(~?)([a-z]+)(\d)$/.exec(word)!;
    return { k: k as Kind, n: +n, i: s.next++, ...(k === 'basket' ? {} : { s: tissue ? 1 : 2 }) } as Cell;
  });
  for (const c of s.cells) if (c && c.s !== 2) see(s, c);
  refill(s);
  return s;
}
export const seenKey = (it: { k: Kind; n: number }) => it.k + it.n;
function see(s: State, it: { k: Kind; n: number }) { const key = seenKey(it); if (s.seen.includes(key)) return false; s.seen.push(key); return true; }

export const chapterOf = (s: State) => { const c = CHAPTERS.findIndex(ch => ch.tasks.some(t => !s.done.includes(t.id))); return c < 0 ? CHAPTERS.length : c; };
export const ended = (s: State) => chapterOf(s) === CHAPTERS.length;
export const at = (s: State, p: number): Cell | null => (p >= SHELF ? s.shelf[p - SHELF] : s.cells[p]) ?? null;
function put(s: State, p: number, it: Cell | null) { if (p >= SHELF) s.shelf[p - SHELF] = it; else s.cells[p] = it; }
export const places = (s: State) => [...s.cells.keys(), ...[...s.shelf.keys()].map(i => i + SHELF)];
export const beside = (p: number) => [p % W ? p - 1 : -1, p % W < W - 1 ? p + 1 : -1, p - W, p + W].filter(q => q >= 0 && q < W * H);
export const isFull = (s: State) => s.cells.every(Boolean);
const loose = (c: Cell | null): c is Cell => !!c && !c.s;
export const canMerge = (a: Cell | null, b: Cell | null) => loose(a) && !!b && b.s !== 2 && a.i !== b.i && a.k === b.k && a.n === b.n && a.n < top(a.k);

/** Which chains can be made right now with the tools at hand. */
export function sources(s: State): Set<Chain> {
  const out = new Set<Chain>();
  for (const p of places(s)) { const it = at(s, p); if (loose(it)) for (const [c] of tool(it)?.drops ?? []) out.add(c); }
  return out;
}
/** Chains that somebody is still waiting for (not counting things already made), including the way to a tool that is still missing. */
export function wanted(s: State): Set<Chain> {
  const have = sources(s), out = new Set<Chain>(), used = new Set<number>();
  for (const o of s.orders) for (const [k, n] of o.w) {
    const p = places(s).find(q => { const c = at(s, q); return loose(c) && c.k === k && c.n === n && !used.has(q); });
    if (p !== undefined) { used.add(p); continue; }
    out.add(k);
    if (k === 'fabric' && !have.has('fabric')) out.add('notion');
    if (k === 'letter' && !have.has('letter')) out.add('ink');
  }
  return out;
}

function nearest(s: State, from: number) {
  const x = from >= SHELF ? 3 : from % W, y = from >= SHELF ? H : Math.floor(from / W);
  let best = -1, d = 1e9;
  s.cells.forEach((c, i) => { if (c) return; const e = Math.hypot(i % W - x, Math.floor(i / W) - y) + i / 1000; if (e < d) { d = e; best = i; } });
  return best;
}
/** Gifts wait at the door until there are two free squares, so they never fill the last gap. */
function settle(s: State, ev: Event[]) {
  while (s.wait.length && s.cells.filter(c => !c).length >= 2) {
    const to = nearest(s, 24), it = { ...s.wait.shift()!, i: s.next++ };
    s.cells[to] = it; see(s, it); ev.push({ t: 'arrive', at: to });
  }
}
const giveItem = (s: State, [k, n]: [Kind, number]) => s.wait.push({ k, n, ...(k === 'parcel' && { c: PARCEL }) });

/** Fills the three places at the counter: story requests in order (one per person, so nobody gets ahead of their own news), then everyday ones. */
function refill(s: State) {
  const ch = chapterOf(s);
  while (s.orders.length < SLOTS) {
    if (s.served < 1 && s.orders.length === 1) return; // the first request comes alone
    const id = ASKS.findIndex((a, i) => a.chapter <= ch && ch < CHAPTERS.length && !s.asked.includes(i) && !s.orders.some(o => o.id >= 0 && o.who === a.who));
    if (id >= 0) { s.asked.push(id); s.orders.push({ id, who: ASKS[id].who, w: ASKS[id].wants.map(w => [...w] as Want), key: s.next++ }); }
    else s.orders.push(everyday(s, ch));
  }
}
function everyday(s: State, ch: number): Order {
  const have = [...sources(s)], people = (Object.keys(PEOPLE) as Who[]).filter(w => !s.orders.some(o => o.who === w));
  const pick = <T,>(list: T[]) => list[Math.floor(random(s) * list.length)];
  const after = ch >= CHAPTERS.length, count = random(s) < (after ? 0.45 : 0.25) ? 2 : 1, w: Want[] = [];
  const busy = new Set(s.orders.flatMap(o => o.w.map(x => x[0])));
  for (let j = 0; j < count; j++) {
    const open = have.filter(k => !w.some(x => x[0] === k)), quiet = open.filter(k => !busy.has(k)), k = pick(quiet.length ? quiet : open);
    if (!k) break;
    const low = Math.min(2 + Math.min(ch, 2), askable(k) - 1), high = Math.min(3 + ch - (count > 1 ? 1 : 0), askable(k));
    w.push([k, low + Math.floor(random(s) * (Math.max(high, low) - low + 1))]);
  }
  return { id: -1, who: pick(people), w: w.length ? w : [['thread', 3]], key: s.next++ };
}

/** Where the items for a request are, or null while something is missing. Things on the shelf count too. */
export function found(s: State, o: Order): number[] | null {
  const used: number[] = [];
  for (const [k, n] of o.w) {
    const p = places(s).find(q => { const it = at(s, q); return loose(it) && it.k === k && it.n === n && !used.includes(q); });
    if (p === undefined) return null;
    used.push(p);
  }
  return used;
}

/** Tap a tool: it puts one new item on the nearest free square. */
export function produce(s: State, p: number): Event[] {
  const it = at(s, p);
  if (!loose(it) || p >= SHELF) return [{ t: 'no' }];
  const can = tool(it);
  if (!can) return [{ t: 'no' }];
  const last = it.k === 'parcel' && (it.c ?? 1) <= 1, to = last ? p : nearest(s, p);
  if (to < 0) return [{ t: 'full' }];
  const want = wanted(s), have = sources(s);
  let drops = can.drops;
  if (it.k === 'parcel') drops = [...have].map(c => [c, 10]);
  drops = drops.map(([c, w]) => [c, want.has(c) ? w * 2.5 : w * (idle(s, c) ? 0.3 : 1)]);
  let roll = random(s) * drops.reduce((t, d) => t + d[1], 0), k = drops[0][0];
  for (const [c, w] of drops) { k = c; if ((roll -= w) < 0) break; }
  const luck = random(s);
  const n = it.k === 'parcel' ? 2 + (luck < 0.35 ? 1 : 0) : can.power === 1 ? 1 : can.power === 2 ? (luck < 0.4 ? 2 : 1) : luck < 0.2 ? 3 : luck < 0.65 ? 2 : 1;
  const ev: Event[] = [{ t: 'spawn', from: p, to }];
  if (it.k === 'parcel') { if (last) { s.cells[p] = null; ev.push({ t: 'empty', at: p }); } else it.c = (it.c ?? 1) - 1; }
  const made = { k, n, i: s.next++ };
  s.cells[to] = made; see(s, made); s.moves++;
  settle(s, ev);
  return ev;
}
/** Notions and pens matter less once their best tool is on the board. */
const idle = (s: State, c: Chain) => (c === 'notion' || c === 'ink') && s.cells.some(x => loose(x) && x.k === c && x.n === 6);

/** Drag from one place to another: merge if they match, otherwise move or swap. */
export function move(s: State, from: number, to: number): Event[] {
  const a = at(s, from), b = at(s, to);
  if (from === to || !loose(a) || (to >= SHELF && to - SHELF >= s.shelf.length)) return [{ t: 'no' }];
  const ev: Event[] = [];
  if (canMerge(a, b)) {
    if (to >= SHELF && tool({ k: a.k, n: a.n + 1 })) return [{ t: 'no' }]; // a new tool needs a place on the board
    put(s, from, null);
    const made: Cell = { k: a.k, n: a.n + 1, i: s.next++ };
    put(s, to, made);
    ev.push({ t: 'merge', at: to, tool: !!tool(made), fresh: see(s, made) });
    if (to < SHELF) for (const q of beside(to)) { const c = s.cells[q]; if (c?.s === 2) { c.s = 1; see(s, c); ev.push({ t: 'open', at: q }); } }
  } else {
    if (b?.s) return [{ t: 'no' }];
    if ((to >= SHELF && tool(a)) || (from >= SHELF && b && tool(b))) return [{ t: 'no' }]; // tools stay on the board
    put(s, to, a); put(s, from, b); ev.push({ t: 'move' });
  }
  s.moves++;
  settle(s, ev);
  return ev;
}
/** Tools cannot be put back, except a spare that has an equal or better twin. */
export function canPutBack(s: State, p: number) {
  const it = at(s, p);
  if (!loose(it)) return false;
  if (!tool(it) || it.k === 'parcel') return true;
  return s.cells.some((c, q) => q !== p && loose(c) && c.k === it.k && c.n >= it.n && !!tool(c));
}
export function putBack(s: State, p: number): Event[] {
  if (!canPutBack(s, p)) return [{ t: 'no' }];
  put(s, p, null); s.moves++;
  const ev: Event[] = [{ t: 'free', at: p }];
  settle(s, ev);
  return ev;
}
/** Hand a finished request over. */
export function give(s: State, slot: number): Event[] {
  const o = s.orders[slot], used = o && found(s, o);
  if (!used) return [{ t: 'no' }];
  const after = ended(s), ev: Event[] = used.map(p => ({ t: 'free', at: p }));
  for (const p of used) put(s, p, null);
  if (after) s.stitches++; else s.thimbles += pay(o.w);
  s.served++; s.moves++;
  const gift = o.id >= 0 ? ASKS[o.id].gift : after && s.stitches % MOTIF === 0 ? (['parcel', 1] as [Kind, number]) : undefined;
  if (gift) giveItem(s, gift);
  settle(s, ev);
  s.orders.splice(slot, 1);
  refill(s);
  return ev;
}
/** What still has to happen before a repair can be started. The last repair of a chapter tells its big news, so it comes last. */
export function blocked(s: State, id: string): '' | 'later' | 'others' | 'square' {
  const t = TASKS.find(x => x.id === id), ch = chapterOf(s);
  if (!t || t.chapter > ch) return 'later';
  const list = CHAPTERS[t.chapter].tasks;
  if (list[list.length - 1].id === id && list.some(x => x.id !== id && !s.done.includes(x.id))) return 'others';
  return id === 'sampler' && (!s.asked.includes(lastSquare()) || s.orders.some(o => o.id === lastSquare())) ? 'square' : '';
}
export const canRestore = (s: State, id: string) => Object.hasOwn(PRICE, id) && !s.done.includes(id) && s.thimbles >= PRICE[id] && !blocked(s, id);
/** Spend thimbles on one repair. */
export function restore(s: State, id: string): Event[] {
  if (!canRestore(s, id)) return [{ t: 'no' }];
  const t = TASKS.find(x => x.id === id)!, ev: Event[] = [];
  s.thimbles -= PRICE[id]; s.done.push(id); s.moves++;
  if (t.gift) giveItem(s, t.gift);
  if (t.shelf) s.shelf.push(null);
  if (ended(s)) s.orders = s.orders.filter(o => o.id < 0); // nobody asks for party flags after the party
  settle(s, ev);
  refill(s);
  return ev;
}
/** A kind suggestion: a pair that merges, matches under tissue first. */
export function pair(s: State, keep: Set<number> = new Set()): [number, number] | null {
  const all = places(s).filter(p => { const c = at(s, p); return c && c.s !== 2; });
  let best: [number, number] | null = null, score = -1;
  for (const a of all) for (const b of all) {
    const x = at(s, a), y = at(s, b);
    if (a === b || keep.has(a) || keep.has(b) || !canMerge(x, y) || (b >= SHELF && tool({ k: x!.k, n: x!.n + 1 }))) continue;
    const v = (y!.s ? 100 : 0) + (b < SHELF ? 10 * beside(b).filter(q => s.cells[q]?.s === 2).length : 0) + x!.n;
    if (v > score) { score = v; best = [a, b]; }
  }
  return best;
}
/** Things a waiting request already needs, so that hints never merge them away. */
export function reserved(s: State) {
  const keep = new Set<number>();
  for (const o of s.orders) for (const [k, n] of o.w) {
    const p = places(s).find(q => { const c = at(s, q); return loose(c) && c.k === k && c.n === n && !keep.has(q); });
    if (p !== undefined) keep.add(p);
  }
  return keep;
}

/** Makes an old or damaged save playable again. Null if there is nothing worth keeping. */
export function repair(raw: unknown): State | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (!Array.isArray(r.cells)) return null;
  const int = (x: unknown, or: number) => (typeof x === 'number' && Number.isFinite(x) ? Math.min(1e9, Math.max(0, Math.floor(x))) : or);
  const s = begin(typeof r.rng === 'number' && Number.isFinite(r.rng) ? r.rng : 1);
  s.rng = typeof r.rng === 'number' && Number.isFinite(r.rng) ? r.rng | 0 : 1;
  const ids = new Set<number>();
  let next = int(r.next, 1);
  const item = (x: any): Cell | null => {
    if (!x || typeof x !== 'object' || !Object.hasOwn(CHAINS, x.k) || !Number.isInteger(x.n) || x.n < 1 || x.n > top(x.k)) return null;
    let i = int(x.i, 0);
    if (!i || ids.has(i)) i = 1e6 + ids.size;
    ids.add(i); next = Math.max(next, i + 1);
    return { k: x.k, n: x.n, i, ...((x.s === 1 || x.s === 2) && { s: x.s }), ...(x.k === 'parcel' && { c: Math.min(PARCEL, Math.max(1, int(x.c, PARCEL))) }) };
  };
  s.done = TASKS.filter(t => Array.isArray(r.done) && r.done.includes(t.id)).map(t => t.id);
  const ch = chapterOf(s); // a later chapter's repairs cannot be done before an earlier chapter's
  s.done = s.done.filter(id => TASKS.find(t => t.id === id)!.chapter <= ch);
  s.cells = Array.from({ length: W * H }, (_, i) => item((r.cells as unknown[])[i]));
  const size = SLOTS + TASKS.filter(t => t.shelf && s.done.includes(t.id)).length, shelf = Array.isArray(r.shelf) ? r.shelf : [];
  s.shelf = Array.from({ length: size }, (_, i) => { const it = item(shelf[i]); if (it) delete it.s; return it && !tool(it) ? it : null; });
  s.wait = (Array.isArray(r.wait) ? r.wait : []).flatMap(x => { const it = item(x); return it ? [{ k: it.k, n: it.n, ...(it.c && { c: it.c }) }] : []; });
  s.thimbles = int(r.thimbles, 0); s.served = int(r.served, 0); s.stitches = int(r.stitches, 0); s.moves = int(r.moves, 0);
  s.asked = [...new Set((Array.isArray(r.asked) ? r.asked : []).filter((x): x is number => Number.isInteger(x) && x >= 0 && x < ASKS.length))];
  s.orders = (Array.isArray(r.orders) ? r.orders : []).flatMap((o: any) => {
    if (!o || !Object.hasOwn(PEOPLE, o.who) || !Array.isArray(o.w)) return [];
    const w = o.w.filter((x: any) => Array.isArray(x) && ORDERED.includes(x[0]) && Number.isInteger(x[1]) && x[1] >= 1 && x[1] <= askable(x[0])).slice(0, 2);
    if (!w.length) return [];
    const story = Number.isInteger(o.id) && !!ASKS[o.id] && ASKS[o.id].who === o.who;
    return [{ id: story ? o.id : -1, who: o.who, w: story ? ASKS[o.id].wants.map(x => [...x] as Want) : w, key: int(o.key, 0) || next++ } as Order];
  }).slice(0, SLOTS);
  // A story request marked as asked but not at the counter counts as served; one at the counter counts as asked.
  for (const o of s.orders) if (o.id >= 0 && !s.asked.includes(o.id)) s.asked.push(o.id);
  if (s.asked.length > 1) s.served = Math.max(1, s.served);
  s.seen = [...new Set((Array.isArray(r.seen) ? r.seen : []).filter((x): x is string => { const m = /^([a-z]+)(\d)$/.exec(String(x)); return !!m && Object.hasOwn(CHAINS, m[1]) && +m[2] >= 1 && +m[2] <= top(m[1] as Kind); }))];
  s.next = next;
  // The three basic tools must exist once they have been earned.
  const due: Kind[] = ['basket', ...(s.served > 0 ? ['cart' as const] : []), ...(s.done.includes('rug') ? ['flossbox' as const] : [])];
  for (const k of due) if (!s.cells.some(c => loose(c) && c.k === k) && !s.wait.some(x => x.k === k)) s.wait.unshift({ k, n: 1 });
  if (s.cells.filter(c => !c).length < 2 && s.wait.some(x => TOOLS.includes(x.k)) && !s.cells.some(c => loose(c) && !tool(c))) s.cells = s.cells.map((c, i) => (i >= 14 && i < 35 && !(c && !c.s && tool(c)) ? null : c));
  for (const p of places(s)) { const c = at(s, p); if (c && c.s !== 2) see(s, c); }
  settle(s, []);
  refill(s);
  return s;
}
