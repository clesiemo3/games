import test from 'node:test';
import { slow } from '../../scripts/slow.ts';
import assert from 'node:assert/strict';
import { CHAINS, ORDERED, askable, tool, top, units, type Kind } from '../src/items.ts';
import { ASKS, CHAPTERS, LAMP, PEOPLE, PRICE, TASKS, lastSquare, pay } from '../src/story.ts';
import { H, SHELF, W, at, begin, beside, blocked, canMerge, canPutBack, chapterOf, ended, found, give, isFull, move, pair, places, produce, putBack, repair, reserved, restore, sources, type Cell, type State } from '../src/rules.ts';
import { picture } from '../src/art.ts';
import { portrait } from '../src/people.ts';
import { house } from '../src/house.ts';
import { MOTIFS, motif } from '../src/motifs.ts';
import { open } from '../src/store.ts';
import { carelessStep, finish, note, sensibleStep } from './player.ts';

const dice = (seed: number) => () => ((seed = (seed * 48271) % 2147483647) - 1) / 2147483646;
const empty = (): State => { const s = begin(5); s.cells = s.cells.map(c => (c && !c.s ? c : null)); return s; };
const put = (s: State, p: number, k: Kind, n: number, more: Partial<Cell> = {}) => { s.cells[p] = { k, n, i: s.next++, ...more }; };
const SEEDS = Array.from({ length: 24 }, (_, i) => (i + 1) * 104729);
const quantile = (l: number[], q: number) => [...l].sort((a, b) => a - b)[Math.floor((l.length - 1) * q)];

test('merging: twins make the next step, and nothing else does', () => {
  const s = empty(); put(s, 0, 'thread', 2); put(s, 1, 'thread', 2); put(s, 2, 'thread', 3); put(s, 3, 'button', 2);
  assert.equal(canMerge(at(s, 0), at(s, 3)), false);
  move(s, 0, 1); assert.deepEqual([s.cells[0], s.cells[1]!.n], [null, 3]);
  move(s, 1, 2); assert.equal(s.cells[2]!.n, 4);
  put(s, 10, 'button', top('button')); put(s, 11, 'button', top('button'));
  assert.equal(canMerge(at(s, 10), at(s, 11)), false);
  move(s, 2, 3); assert.deepEqual([s.cells[2]!.k, s.cells[3]!.k], ['button', 'thread'], 'different things swap');
});
test('dust sheets lift beside a merge; tissue needs a match and cannot be moved', () => {
  const s = empty(); put(s, 8, 'book', 1); put(s, 9, 'book', 1, { s: 1 }); put(s, 10, 'ink', 1, { s: 2 }); put(s, 20, 'ink', 3, { s: 2 });
  assert.equal(move(s, 9, 8)[0].t, 'no'); assert.equal(move(s, 8, 10)[0].t, 'no'); assert.equal(putBack(s, 9)[0].t, 'no');
  move(s, 8, 9);
  assert.equal(s.cells[9]!.s, undefined); assert.equal(s.cells[9]!.n, 2); assert.equal(s.cells[10]!.s, 1); assert.equal(s.cells[20]!.s, 2);
});
test('tools: produce beside themselves, stop when full, stay on the board', () => {
  const s = empty(), b = s.cells.findIndex(c => c?.k === 'basket');
  const ev = produce(s, b); assert.equal(ev[0].t, 'spawn'); assert.ok(beside(b).includes((ev[0] as { to: number }).to));
  while (!isFull(s)) produce(s, b);
  const same = structuredClone(s); assert.deepEqual(produce(s, b), [{ t: 'full' }]); assert.deepEqual(s, same, 'a refused tap changes nothing');
  assert.equal(putBack(s, b)[0].t, 'no'); assert.equal(move(s, b, SHELF)[0].t, 'no');
});
test('a spare tool can be put back, the last one cannot', () => {
  const s = empty(); put(s, 0, 'notion', 6); assert.equal(canPutBack(s, 0), false);
  put(s, 1, 'notion', 5); assert.equal(canPutBack(s, 1), true); assert.equal(canPutBack(s, 0), false);
});
test('parcels hold five things and then make room', () => {
  const s = empty(); put(s, 0, 'parcel', 1, { c: 5 });
  for (let i = 0; i < 5; i++) assert.equal(produce(s, 0)[0].t, 'spawn');
  assert.notEqual(s.cells[0]?.k, 'parcel'); assert.equal(s.cells.filter(Boolean).length, 6);
});
test('the board text and the story are sound', () => {
  const s = begin(1); assert.equal(s.cells.length, W * H); assert.equal(TASKS.length, 44); assert.equal(new Set(TASKS.map(t => t.id)).size, 44, 'repairs have their own names'); assert.equal(ASKS[lastSquare()].wants[0].join(), 'floss,8'); assert.equal(lastSquare(), 58, 'old request numbers stay');
  for (const a of ASKS) { assert.ok(a.wants.length <= (a.pick ? 3 : 2)); assert.ok(a.line.length <= 135 && a.thanks.length <= 100, a.line); for (const [k, n] of a.wants) assert.ok(ORDERED.includes(k) && n >= 1 && n <= askable(k), `${a.line} ${k}${n}`); }
  CHAPTERS.forEach((c, i) => {
    const earn = c.asks.reduce((t, a) => t + pay(a.wants), 0), cost = c.tasks.reduce((t, x) => t + PRICE[x.id], 0), hardest = Math.max(...c.asks.map(a => pay(a.wants)));
    assert.ok(cost < earn, `chapter ${i + 1} costs ${cost}, pays ${earn}`); console.log(`  ${c.title}: ${c.asks.length} requests pay ${earn}, repairs cost ${cost}, hardest request pays ${hardest}, ${c.asks.reduce((t, a) => t + a.wants.reduce((u, w) => u + units(w[1], w[0]), 0), 0)} first-step items`);
  });
});
test('every item, face, room and sampler picture draws', () => {
  for (const [k, c] of Object.entries(CHAINS)) for (let n = 1; n <= c.steps.length; n++) assert.ok(!/undefined|NaN/.test(picture(k as Kind, n)), k + n);
  const all = Object.entries(CHAINS).flatMap(([k, c]) => c.steps.map((_, i) => picture(k as Kind, i + 1)));
  assert.equal(new Set(all).size, all.length, 'no two items look the same');
  for (const w of Object.keys(PEOPLE)) assert.ok(!/undefined|NaN/.test(portrait(w as never)));
  for (let i = 0; i <= TASKS.length; i++) assert.ok(!/undefined|NaN/.test(house(TASKS.slice(0, i).map(t => t.id), Math.min(CHAPTERS.length, Math.floor(i / 4)), '', i % 2)));
  for (const [i, m] of MOTIFS.entries()) { assert.equal(new Set(m.rows.map(r => r.length)).size, 1, m.name); assert.equal(m.rows.length, 8, m.name); assert.ok(!/undefined|NaN/.test(motif(i))); }
});

slow('the sensible player finishes the whole story from many seeds, and carries on after it', () => {
  const totals: number[] = [], chapters: number[][] = CHAPTERS.map(() => []);
  for (const seed of SEEDS) {
    const s = begin(seed), marks = finish(s);
    assert.ok(ended(s), `seed ${seed} stopped in chapter ${chapterOf(s) + 1} after ${s.moves} moves`);
    totals.push(s.moves); marks.forEach((m, i) => chapters[i].push(m - (marks[i - 1] ?? 0)));
    const served = s.served; for (let i = 0; i < 1000; i++) sensibleStep(s);
    assert.ok(s.served > served + 5 && s.stitches > 5, 'endless requests keep going');
  }
  console.log(`  moves to the ending: least ${Math.min(...totals)}, middle ${quantile(totals, 0.5)}, most ${Math.max(...totals)}; by chapter (middle) ${chapters.map(c => quantile(c, 0.5)).join(', ')}`);
});
slow('a player who tidies late still finishes: only merges when the board is nearly full', () => {
  const totals: number[] = []; let least = 99; note.putBacks = 0;
  for (const seed of SEEDS.slice(0, 8)) {
    const s = begin(seed); let guardMoves = 0;
    while (!ended(s) && guardMoves++ < 60000) {
      const free = s.cells.filter(c => !c).length; least = Math.min(least, free);
      const tools = s.cells.flatMap((c, i) => (c && !c.s && tool(c) ? [i] : []));
      if (free > 2 && guardMoves % 3) produce(s, tools[guardMoves % tools.length]); else sensibleStep(s);
    }
    assert.ok(ended(s)); totals.push(s.moves);
  }
  console.log(`  late tidier: middle ${quantile(totals, 0.5)} moves, fewest free squares ${least}, put back ${note.putBacks} things`);
});
slow('a careless player does not finish in the same number of moves, and gets jammed', () => {
  let won = 0; const got: number[] = []; let jams = 0;
  for (const seed of SEEDS) { const s = begin(seed), r = dice(seed); let tries = 0; while (s.moves < 2500 && tries++ < 20000 && !ended(s)) carelessStep(s, r); won += +ended(s); got.push(s.done.length); jams += +isFull(s); }
  console.log(`  careless: ${won} of ${SEEDS.length} finished, middle ${quantile(got, 0.5)} of 44 repairs (most ${Math.max(...got)}), board full at the end in ${jams}`);
  assert.equal(won, 0);
});
slow('a full board can always be recovered, and the story then finished', () => {
  let boards = 0, worst = 0;
  for (const seed of SEEDS) {
    const s = begin(seed), r = dice(seed + 7);
    for (let i = 0; i < (seed % 5000) + 50; i++) (r() < 0.5 ? sensibleStep(s) : carelessStep(s, r));
    // Jam it on purpose: tap tools until nothing fits, then fill the shelf as well.
    for (let i = 0; i < 400; i++) { const t = places(s).find(p => { const c = at(s, p); return c && !c.s && tool(c) && c.k !== 'parcel' && c.k !== 'press'; })!; if (isFull(s)) { const slot = s.shelf.indexOf(null) >= 0 ? s.shelf.indexOf(null) : s.under.includes(null) ? 4 : -1, q = s.cells.findIndex(c => c && !c.s && !tool(c)); if (slot < 0 || q < 0) break; move(s, q, SHELF + slot); } else produce(s, t); }
    assert.ok(isFull(s) && s.shelf.every(Boolean), 'jammed'); boards++;
    assert.ok(pair(s) || places(s).some(p => canPutBack(s, p)), 'there is a way out');
    const from = s.moves; finish(s); assert.ok(ended(s), `seed ${seed}`); worst = Math.max(worst, s.moves - from);
  }
  console.log(`  ${boards} jammed boards recovered and finished, longest ${worst} moves`);
});
test('the worst possible board: every square different, nothing merges', () => {
  // All loose, no pairs, no way to serve anyone. Putting things back must still open it up.
  const s = begin(3), kinds = ORDERED.flatMap(k => Array.from({ length: askable(k) }, (_, i) => [k, i + 1] as const));
  s.cells = Array.from({ length: W * H }, (_, i) => { const it = i ? kinds[i - 1] : (['basket', 1] as const); return it ? { k: it[0], n: it[1], i: s.next++ } : null; });
  s.shelf = s.shelf.map(() => null); s.orders = [];
  assert.ok(isFull(s)); assert.equal(pair(s), null); assert.equal(produce(s, 0)[0].t, 'full');
  assert.equal(s.cells.filter((_, p) => canPutBack(s, p)).length, W * H - 1);
  const p = s.cells.findIndex((_, q) => canPutBack(s, q)); putBack(s, p); assert.equal(produce(s, 0)[0].t, 'spawn');
});
test('nothing asked for is ever impossible: its source exists or can be merged towards', () => {
  for (const seed of SEEDS.slice(0, 8)) { const s = begin(seed); for (let i = 0; i < 6000; i++) {
    const have = sources(s); for (const o of s.orders) for (const [k] of o.w) assert.ok(have.has(k) || (k === 'fabric' && have.has('notion')) || (k === 'letter' && have.has('ink')) || s.wait.length > 0, `${k} in chapter ${chapterOf(s) + 1}`);
    sensibleStep(s); } }
});
test('saves: a reload at any moment gives back exactly the same game and the same future', () => {
  for (const seed of SEEDS.slice(0, 5)) {
    const s = begin(seed), r = dice(seed);
    for (let i = 0; i < 7000; i++) {
      if (r() < 0.2) carelessStep(s, r); else sensibleStep(s);
      if (i % 17 && i > 60) continue;
      const back = open(JSON.stringify({ v: 1, state: s, hist: [s], say: ['door'], tips: ['room'], sound: false }))!;
      assert.deepEqual(back.state, s, `seed ${seed}, step ${i}`); assert.deepEqual(back.hist[0], s); assert.deepEqual([back.say, back.tips, back.sound], [['door'], ['room'], false]);
    }
    const twin = open(JSON.stringify({ state: s }))!.state!; for (let i = 0; i < 200; i++) { sensibleStep(s); sensibleStep(twin); } assert.deepEqual(twin, s);
  }
});
test('saves: damaged ones still open and can still be finished', () => {
  for (const bad of ['', '{', 'null', '7', '"x"', '[]', '{"state":5}', '{"state":{"cells":"no"}}']) assert.equal(open(bad)?.state ?? null, null);
  const junk = [null, -1, 1e99, 'x', [], {}, true, { k: 'constructor', n: 1 }, { k: 'thread', n: 99 }, [['thread', 3]]];
  let mended = 0;
  for (const seed of SEEDS) {
    const s = begin(seed), r = dice(seed); for (let i = 0; i < seed % 5500; i++) sensibleStep(s);
    const raw = JSON.parse(JSON.stringify(s)), pick = <T,>(l: T[]) => l[Math.floor(r() * l.length)];
    for (let j = 0; j < 4; j++) { const key = pick(Object.keys(raw).filter(k => k !== 'cells')); if (r() < 0.5 && Array.isArray(raw[key]) && raw[key].length) raw[key][Math.floor(r() * raw[key].length)] = pick(junk); else if (r() < 0.3) delete raw[key]; else raw[key] = pick(junk); }
    for (let j = 0; j < 5; j++) raw.cells[Math.floor(r() * 49)] = pick(junk);
    const back = repair(raw); assert.ok(back); finish(back); assert.ok(ended(back), `seed ${seed}`); mended++;
  }
  console.log(`  ${mended} damaged saves opened and finished`);
});
test('the story keeps its order: big news last, nobody ahead of themselves, no old requests after the ending', () => {
  for (const seed of SEEDS.slice(0, 8)) {
    const s = begin(seed), heard = new Map<string, number>(); s.thimbles = 0;
    while (!ended(s)) {
      for (const o of s.orders) if (o.id >= 0) { assert.ok(o.id >= (heard.get(o.who) ?? -1)); heard.set(o.who, o.id); }
      for (const o of s.orders) if (o.id >= 0) { const a = ASKS[o.id], ch = chapterOf(s); assert.ok(a.chapter <= ch && ch <= (a.until ?? ch) && (ch < LAMP || a.chapter >= LAMP), `old news: ${a.line}`); }
      const story = s.orders.filter(o => o.id >= 0).map(o => o.who); assert.equal(new Set(story).size, story.length);
      sensibleStep(s);
    }
    CHAPTERS.forEach((c, i) => assert.equal(s.done[i * 4 + 3], c.tasks[3].id));
    assert.ok(s.asked.includes(lastSquare())); assert.ok(s.orders.every(o => o.id < 0) && s.orders.length === 3);
  }
  const rich = begin(1); rich.thimbles = 999; for (const t of TASKS) restore(rich, t.id); assert.ok(!ended(rich), 'the last square has to be made'); assert.equal(blocked(rich, 'sampler'), 'square');
});
test('hints never merge away something a visitor is waiting for', () => {
  const s = empty(); s.orders = [{ id: -1, who: 'bram', w: [['thread', 2]], key: 1 }]; put(s, 0, 'thread', 2); put(s, 1, 'thread', 2);
  assert.equal(pair(s, reserved(s)), null); assert.deepEqual(found(s, s.orders[0]), [0]);
  give(s, 0); assert.equal(s.cells[0], null); assert.ok(s.cells[1]);
});
