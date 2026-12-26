// Two pretend players. The sensible one plays the way the game suggests; the careless one pokes at things.
import { DRAWER, SHELF, UNDER, ended, at, canPutBack, canRestore, chapterOf, found, give, isFull, lifts, move, pair, places, produce, putBack, reserved, restore, turn, wanted, type State } from '../src/rules.ts';
import { TASKS } from '../src/story.ts';
import { tool, top, units, type Chain } from '../src/items.ts';
export const note = { putBacks: 0, fullTimes: 0 };

/** Cloth and pages of the right size go into the press; a golden needle goes on the best thing somebody is waiting for. */
function handiwork(s: State): boolean {
  const all = places(s).filter(p => p < UNDER), press = all.find(p => at(s, p)?.k === 'press'), needle = all.find(p => at(s, p)?.k === 'needle');
  if (press !== undefined) {
    const held = at(s, press)!, sizes = s.orders.flatMap(o => o.w).filter(w => w[0] === 'bound' && !places(s).some(p => at(s, p)?.k === 'bound' && at(s, p)?.n === w[1])).map(w => w[1] + 1);
    for (const n of sizes) {
      const has = (k: string) => all.find(p => { const c = at(s, p); return c && !c.s && c.k === k && c.n === n; });
      const cloth = has('fabric'), pages = has('book');
      if (held.f === n && pages !== undefined) { move(s, pages, press); return true; }
      if (held.b === n && cloth !== undefined) { move(s, cloth, press); return true; }
      if (cloth !== undefined && pages !== undefined && !held.f && !held.b) { move(s, cloth, press); return true; }
    }
    if ((held.f || held.b) && !sizes.includes((held.f ?? held.b)!) && !isFull(s)) { produce(s, press); return true; }
  }
  if (needle !== undefined) {
    const short = s.orders.flatMap(o => o.w), good = all.filter(p => { const c = at(s, p); return lifts(at(s, needle), c) && !tool(c!) && short.some(w => w[0] === c!.k && w[1] === c!.n + 1); }).sort((a, b) => at(s, b)!.n - at(s, a)!.n)[0];
    if (good !== undefined && at(s, good)!.n > 3) { move(s, needle, good); return true; }
  }
  return false;
}
export function sensibleStep(s: State): boolean {
  const task = TASKS.find(t => canRestore(s, t.id));
  if (task) { restore(s, task.id); return true; }
  const ready = s.orders.findIndex(o => found(s, o));
  if (ready >= 0) { give(s, ready, s.moves % 2 ? 1 : 0); return true; }
  if (s.done.includes('sampler') && handiwork(s)) return true;
  const keep = reserved(s, true), p = pair(s, keep);
  if (p) { move(s, p[0], p[1]); return true; }
  const rack = s.done.includes('rail') ? s.shelf.findIndex((x, i) => !(i + SHELF === DRAWER && s.under.length) && !(x && tool(x))) : -1, loose = s.cells.findIndex(c => c && !c.s && tool(c) && c.k !== 'parcel');
  if (rack >= 0 && loose >= 0 && s.cells.filter(c => c && !c.s && tool(c)).length > 1) { move(s, loose, SHELF + rack); return true; } // tools stand on the shelf
  if (!isFull(s)) {
    const want = wanted(s), tools = places(s).filter(i => { const c = at(s, i); return c && !c.s && c.k !== 'press' && tool(c); });
    const worth = (i: number) => { const c = at(s, i)!, t = tool(c)!; return c.k === 'parcel' ? 1000 : t.drops.reduce((v, [k, w]) => v + (want.has(k) ? w * t.power : 0), 0) + t.power; };
    tools.sort((a, b) => worth(b) - worth(a));
    // Take turns between useful tools, so that no request is forgotten.
    const useful = tools.filter(i => worth(i) > 5), list = useful.length ? useful : tools, first = at(s, list[0])!.k === 'parcel';
    produce(s, first ? list[0] : list[s.moves % list.length]);
    return true;
  }
  note.fullTimes++;
  const slot = s.shelf.findIndex((x, i) => !x || (i + SHELF === DRAWER && s.under.includes(null))), want = wanted(s);
  const value = (q: number) => { const c = at(s, q)!; return c.n === top(c.k) ? 0 : units(c.n, c.k as Chain) + (want.has(c.k as Chain) ? 1000 : 0); };
  const spare = places(s).filter(q => q < SHELF && !keep.has(q) && canPutBack(s, q)).sort((a, b) => value(a) - value(b)); // finished things nobody asked for go first
  if (slot >= 0) { const q = places(s).filter(x => x < SHELF && !at(s, x)?.s && !tool(at(s, x)!))[0]; if (q !== undefined) { move(s, q, SHELF + slot); return true; } }
  const q = spare[0] ?? places(s).find(x => x < UNDER && canPutBack(s, x));
  if (q === undefined) return false;
  note.putBacks++; putBack(s, q);
  return true;
}
/** Plays on until the story has reached `chapter`, or to the very end. Gives the number of moves at the end of each chapter. */
export function finish(s: State, limit = 60000, chapter = 99) {
  const marks: number[] = [], start = s.moves;
  let ch = chapterOf(s);
  while (!ended(s) && ch < chapter && s.moves - start < limit) { if (!sensibleStep(s)) break; if (chapterOf(s) !== ch) { ch = chapterOf(s); marks.push(s.moves - start); } }
  return marks;
}
/** Taps a random square, drags random things about, merges only what it happens to notice, never tidies up, and does not read requests. */
export function carelessStep(s: State, random: () => number) {
  const any = <T,>(l: T[]) => l[Math.floor(random() * l.length)], r = random();
  if (r < 0.03) { const t = TASKS.find(x => canRestore(s, x.id)); if (t) restore(s, t.id); return; }
  if (r < 0.06) { const i = Math.floor(random() * 3); if (s.orders[i]) give(s, i); return; }
  if (r < 0.07 && s.under.length) { turn(s); return; }
  const full = places(s).filter(p => p < UNDER && at(s, p) && !at(s, p)!.s);
  if (r < 0.7) { const tools = full.filter(p => tool(at(s, p)!)); if (tools.length) produce(s, any(tools)); return; }
  move(s, any(full), any(places(s).filter(p => p < UNDER)));
}
