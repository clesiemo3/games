// The second part: its own rules, and the saves of people who had already finished the first.
import test from 'node:test';
import { slow } from '../../scripts/slow.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkFeats } from '../../scripts/feats-check.ts';
import { FEATS, GUIDE } from '../src/feats.ts';
import { ASKS, CHAPTERS, FROM, LAMP, PEOPLE, TASKS } from '../src/story.ts';
import { SOURCE, tool, top, type Kind } from '../src/items.ts';
import { DRAWER, SHELF, UNDER, at, begin, canPutBack, chapterOf, ended, found, give, move, pictureOf, places, produce, putBack, reserved, restore, sources, turn, type Cell, type State } from '../src/rules.ts';
import { open } from '../src/store.ts';
import { finish, sensibleStep } from './player.ts';

const OLD = (JSON.parse(readFileSync(new URL('./old-saves.json', import.meta.url), 'utf8')) as any[]);
const put = (s: State, p: number, k: Kind, n: number, more: Partial<Cell> = {}) => { const it = { k, n, i: s.next++, ...more }; if (p >= SHELF) s.shelf[p - SHELF] = it; else s.cells[p] = it; };
/** A nearly empty board, as if everything before `chapter` had been repaired. */
function far(chapter = 10): State {
  const s = begin(5); s.cells = s.cells.map(() => null); s.done = TASKS.filter(t => t.chapter < chapter).map(t => t.id); s.shelf = Array(5).fill(null); s.wait = [];
  if (s.done.includes('drawer')) s.under = [null, null];
  s.orders = []; put(s, 24, 'basket', 1); return s;
}

test('a finished game from the old version carries on: same board, same sampler, and the new part begins', () => {
  for (const raw of OLD.slice(0, 6)) {
    const was = raw.state as State, save = open(JSON.stringify(raw))!, s = save.state!;
    assert.equal(chapterOf(s), LAMP); assert.equal(s.stitches, was.stitches); assert.deepEqual(s.shelf, was.shelf);
    was.cells.forEach((c, p) => { if (c) assert.deepEqual(s.cells[p], c, 'nothing on the board moved'); });
    assert.ok([...s.cells, ...s.wait].some(c => c?.k === 'wheel'), 'the spinning wheel arrives'); assert.ok(s.orders.some(o => o.id >= 0), 'the new story is at the counter'); assert.equal(s.orders.length, 3);
    assert.deepEqual(save.say, [...raw.say, 'intro5'], 'told once, after anything unread'); assert.ok(s.thimbles <= 12);
    const again = open(JSON.stringify(save))!; assert.deepEqual(again.say, save.say); assert.deepEqual(again.state, s, 'opening it twice changes nothing more');
    for (let n = 0; n * 3 < was.stitches; n++) assert.equal(pictureOf(s, n), n % 12, 'finished pictures stay');
    assert.deepEqual(open(JSON.stringify({ ...save, say: [] }))!.say, []);
    for (const id of ['curtain', 'opening']) assert.ok(FEATS.list.find(f => f.id === id)!.when!(raw));
  }
  const mid = open(JSON.stringify(OLD[6]))!; assert.deepEqual(mid.say, []); assert.deepEqual(mid.state!.cells, OLD[6].state.cells); assert.deepEqual(mid.state!.orders, OLD[6].state.orders); assert.equal(mid.state!.thimbles, OLD[6].state.thimbles);
});
slow('every old save can be played to the new ending and on into the sampler', () => {
  for (const raw of OLD) {
    const s = open(JSON.stringify(raw))!.state!, before = s.stitches; finish(s); assert.ok(ended(s)); assert.equal(s.stitches, before);
    for (let i = 0; i < 800; i++) sensibleStep(s); assert.ok(s.stitches > before + 3, 'the long sampler goes on');
    assert.deepEqual(open(JSON.stringify({ v: 1, state: s }))!.state, s);
  }
});
test('tools stand on the shelf once the rail is up, work there, and stay out of the drawer', () => {
  const s = far(5); assert.equal(move(s, 24, SHELF)[0].t, 'no');
  s.done.push('landing', 'rail'); assert.equal(move(s, 24, SHELF)[0].t, 'move'); assert.ok(sources(s).has('thread')); assert.equal(produce(s, SHELF)[0].t, 'spawn');
  assert.equal(canPutBack(s, SHELF), false, 'the last basket stays');
  const d = far(); assert.equal(move(d, 24, DRAWER)[0].t, 'no'); put(d, SHELF + 4, 'notion', 4); put(d, 0, 'notion', 4); assert.equal(move(d, 0, DRAWER)[0].t, 'no', 'no new tool in the drawer');
});
test('a tool on the last shelf place moves over when that place becomes a drawer', () => {
  for (const full of [false, true]) {
    const s = far(8); put(s, DRAWER, 'wheel', 2); if (full) for (let i = 0; i < 4; i++) put(s, SHELF + i, 'basket', 1);
    s.thimbles = 999; restore(s, 'drawer');
    assert.equal(places(s).filter(p => at(s, p)?.k === 'wheel').length, 1); assert.notEqual(at(s, DRAWER)?.k, 'wheel');
  }
});
test('young plants grow beside a merge, up to a herb pot, and only when loose', () => {
  const s = far(); put(s, 0, 'thread', 1); put(s, 1, 'thread', 1); put(s, 2, 'bloom', 1); put(s, 8, 'bloom', 2); put(s, 9, 'bloom', 1);
  const ev = move(s, 0, 1); assert.equal(ev.filter(e => e.t === 'grow').length, 2); assert.deepEqual([s.cells[2]!.n, s.cells[8]!.n, s.cells[9]!.n], [2, 3, 1]);
  put(s, 0, 'thread', 2); move(s, 0, 1); assert.equal(s.cells[8]!.n, 3, 'a herb pot is grown up');
  for (const a of ASKS) for (const [k, n] of a.wants) if (k === 'bloom') assert.ok(n > 3, 'nobody waits for something that may grow away');
});
test('the book press: cloth and pages in either order, one step below the plainer, and nothing lost', () => {
  const s = far(); put(s, 30, 'press', 1); put(s, 0, 'fabric', 4); put(s, 1, 'book', 3); put(s, 2, 'fabric', 1); put(s, 3, 'fabric', 2);
  assert.equal(move(s, 2, 30)[0].t, 'move', 'a scrap only changes places'); move(s, 30, 2);
  const press = s.cells.findIndex(c => c?.k === 'press');
  assert.equal(move(s, 0, press)[0].t, 'load'); assert.deepEqual(open(JSON.stringify({ state: s }))!.state!.cells[press], s.cells[press], 'a loaded press is saved');
  produce(s, press); assert.ok(s.cells.some(c => c?.k === 'fabric' && c.n === 4), 'taken back');
  move(s, 1, press); const ev = move(s, s.cells.findIndex(c => c?.k === 'fabric' && c.n === 4), press);
  assert.ok(ev.some(e => e.t === 'merge')); assert.equal(s.cells.find(c => c?.k === 'bound')!.n, 2); assert.equal(s.cells[press]!.f ?? s.cells[press]!.b, undefined);
  // Full board, pages from the drawer: the book goes into the drawer, and nothing disappears.
  const f = far(); put(f, 30, 'press', 1, { f: 3 }); for (let p = 0; p < 49; p++) if (!f.cells[p]) put(f, p, 'thread', 7);
  put(f, DRAWER, 'book', 3); f.under = [{ k: 'wool', n: 1, i: f.next++ }, { k: 'wool', n: 2, i: f.next++ }];
  move(f, DRAWER, 30); assert.deepEqual([at(f, DRAWER)!.k, f.under[0]!.k, f.under[1]!.k], ['bound', 'wool', 'wool']);
});
test('the drawer holds three, turns over, and requests find what lies underneath', () => {
  const s = far(); put(s, 0, 'thread', 2); put(s, 1, 'button', 3); put(s, 2, 'wool', 4); put(s, 3, 'ink', 1);
  for (const p of [0, 1, 2]) move(s, p, DRAWER);
  assert.deepEqual([at(s, DRAWER)!.k, s.under[0]!.k, s.under[1]!.k], ['wool', 'button', 'thread']); assert.equal(s.cells[0], null);
  move(s, 3, DRAWER); assert.equal(s.cells[3]!.k, 'wool', 'a fourth thing swaps with the top'); move(s, 3, DRAWER);
  turn(s); assert.equal(at(s, DRAWER)!.k, 'button');
  s.orders = [{ id: -1, who: 'bram', w: [['thread', 2], ['wool', 4]], key: 9 }]; assert.ok(found(s, s.orders[0])!.every(p => p >= UNDER));
  give(s, 0); assert.deepEqual([at(s, DRAWER)!.k, ...s.under], ['button', null, null]);
  putBack(s, DRAWER); assert.equal(at(s, DRAWER), null); assert.equal(turn(s)[0].t, 'no');
});
test('a golden needle lifts anything by one step, tools too, but not the finest', () => {
  const s = far(); put(s, 0, 'needle', 1); put(s, 1, 'floss', top('floss')); assert.equal(move(s, 0, 1)[0].t, 'move'); put(s, 2, 'needle', 1);
  move(s, 2, 24); assert.equal(s.cells[24]!.n, 2); assert.ok(tool(s.cells[24]!)); assert.equal(s.cells[2], null);
});
test('a big order pays the thank-you that was picked', () => {
  const id = ASKS.findIndex(a => a.pick);
  for (const pick of [0, 1] as const) {
    const s = far(9), a = ASKS[id]; a.wants.forEach(([k, n], i) => put(s, i, k, n)); s.orders = [{ id, who: a.who, w: a.wants, key: 7 }];
    assert.equal(reserved(s).size, 3); give(s, 0, pick); assert.equal(s.cells.filter(c => c?.k === a.pick![pick][0]).length, 1);
  }
});
test('the second part is sound: people arrive in time, tools before wishes, thank-yous exist', () => {
  const far2: Partial<Record<Kind, number>> = {}; TASKS.forEach(t => { if (t.gift && !(t.gift[0] in far2)) far2[t.gift[0]] = t.chapter; });
  const need: [Kind, Kind][] = [['wool', 'wheel'], ['bloom', 'trug'], ['bound', 'press'], ['light', 'lampbox']];
  for (const a of ASKS) { for (const [chain, t] of need) if (a.wants.some(w => w[0] === chain)) assert.ok(a.chapter > far2[t]!, a.line); assert.ok(a.chapter >= (FROM[a.who] ?? 0)); if (a.chapter < 10 && a.chapter >= 5) assert.ok(!a.gift || a.gift[0] !== 'needle'); }
  for (const c of CHAPTERS) for (const [who] of [...c.intro, ...c.tasks.flatMap(t => t.says)]) assert.ok(PEOPLE[who] && CHAPTERS.indexOf(c) >= (FROM[who] ?? 0), who);
  assert.equal(Object.keys(SOURCE).length, 12);
  for (const t of ['wheel', 'trug', 'lampbox'] as Kind[]) assert.ok(TASKS.reduce((u, x) => u + (x.gift?.[0] === t ? 2 ** (x.gift[1] - 1) : 0), 0) >= 4, `${t} can become grand`);
});
test('achievements', () => {
  const full = { state: { ...begin(1), done: TASKS.map(t => t.id), seen: GUIDE, served: 200, stitches: 15 }, feats: [] };
  checkFeats(FEATS, { v: 1, state: begin(1), hist: [], say: ['intro0'], tips: [], sound: true, feats: [] }, full);
  assert.deepEqual(open(JSON.stringify({ state: null, feats: ['crab', '<b>', 'crab'] }))!.feats, ['crab']);
});
