// Two pretend players. The sensible one plays the way the game suggests; the careless one pokes at things.
import { ended, at, canPutBack, canRestore, chapterOf, found, give, isFull, move, pair, places, produce, putBack, reserved, restore, wanted, type State } from '../src/rules.ts';
import { TASKS } from '../src/story.ts';
import { tool, top } from '../src/items.ts';
export const note = { putBacks: 0, fullTimes: 0 };

export function sensibleStep(s: State): boolean {
  const task = TASKS.find(t => canRestore(s, t.id));
  if (task) { restore(s, task.id); return true; }
  const ready = s.orders.findIndex(o => found(s, o));
  if (ready >= 0) { give(s, ready); return true; }
  const keep = reserved(s), p = pair(s, keep);
  if (p) { move(s, p[0], p[1]); return true; }
  if (!isFull(s)) {
    const want = wanted(s), tools = s.cells.flatMap((c, i) => (c && !c.s && tool(c) ? [i] : []));
    const worth = (i: number) => { const c = s.cells[i]!, t = tool(c)!; return c.k === 'parcel' ? 1000 : t.drops.reduce((v, [k, w]) => v + (want.has(k) ? w * t.power : 0), 0) + t.power; };
    tools.sort((a, b) => worth(b) - worth(a));
    // Take turns between useful tools, so that no request is forgotten.
    const useful = tools.filter(i => worth(i) > 5), list = useful.length ? useful : tools, first = s.cells[list[0]]!.k === 'parcel';
    produce(s, first ? list[0] : list[s.moves % list.length]);
    return true;
  }
  note.fullTimes++;
  const slot = s.shelf.findIndex(x => !x), want = wanted(s);
  const spare = places(s).filter(q => q < 100 && !keep.has(q) && canPutBack(s, q)).sort((a, b) => { const v = (q: number) => { const c = at(s, q)!; return c.n === top(c.k) ? 0 : c.n + (want.has(c.k as never) ? 20 : 0); }; return v(a) - v(b); }); // finished things nobody asked for go first
  if (slot >= 0) { const q = places(s).filter(x => x < 100 && !at(s, x)?.s && !tool(at(s, x)!))[0]; if (q !== undefined) { move(s, q, 100 + slot); return true; } }
  const q = spare[0] ?? places(s).find(x => canPutBack(s, x));
  if (q === undefined) return false;
  note.putBacks++; putBack(s, q);
  return true;
}
export function finish(s: State, limit = 60000) {
  const marks: number[] = [], start = s.moves;
  let ch = chapterOf(s);
  while (!ended(s) && s.moves - start < limit) { if (!sensibleStep(s)) break; if (chapterOf(s) !== ch) { ch = chapterOf(s); marks.push(s.moves - start); } }
  return marks;
}
/** Taps a random square, drags random things about, merges only what it happens to notice, never tidies up, and does not read requests. */
export function carelessStep(s: State, random: () => number) {
  const any = <T,>(l: T[]) => l[Math.floor(random() * l.length)], r = random();
  if (r < 0.03) { const t = TASKS.find(x => canRestore(s, x.id)); if (t) restore(s, t.id); return; }
  if (r < 0.06) { const i = Math.floor(random() * 3); if (s.orders[i]) give(s, i); return; }
  const full = places(s).filter(p => at(s, p) && !at(s, p)!.s);
  if (r < 0.7) { const tools = full.filter(p => tool(at(s, p)!)); if (tools.length) produce(s, any(tools)); return; }
  move(s, any(full), any(places(s)));
}
