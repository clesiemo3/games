import test from 'node:test';
import assert from 'node:assert/strict';
import { planted } from '../../scripts/planted.ts';
import { checkFeats } from '../../scripts/feats-check.ts';
import { earned } from '../../shared/feats.ts';
import { plain, withFeats } from '../../shared/merges.ts';
import { Deeds } from '../src/deeds.ts';
import { FEATS } from '../src/feats.ts';
import { LAST, choose, launch, newGame, step, trick, wait } from '../src/game.ts';
import { LEVELS } from '../src/levels.ts';
import { join } from '../src/merge.ts';
import { KEY, blank, read } from '../src/store.ts';
import type { Save } from '../src/store.ts';
import { playWithCats } from './bot.ts';
const full = (): Save => ({ done: LEVELS.map(l => l.id), sound: false, best: Object.fromEntries(LEVELS.map(l => [l.id, l.stars[1]])), seen: { toby: true, chego: true, midna: true, cassian: true }, taught: true, turned: true, feats: ['bounce', 'first'] });
test('a save from a stranger cannot bring code along, and a damaged one opens', () => { const s = full(); assert.deepEqual(read(JSON.stringify(s)), s); planted(s, t => read(t)); for (const bad of [null, '{{', 'null', '[]', '7']) assert.deepEqual(read(bad), blank()); const odd = read('{"done":["constructor"],"best":{"constructor":5,"saucepan":9e99}}'); assert.equal(odd.best.constructor, 5); assert.equal(read('{"done":["saucepan"],"best":{"saucepan":9e99}}').best.saucepan, undefined); });
test('achievements keep to the rules', () => { assert.equal(FEATS.key, KEY); checkFeats(FEATS, blank(), full()); });
test('progress from before achievements counts at once', () => { const s = read(JSON.stringify({ done: LEVELS.slice(0, 11).map(l => l.id), best: {}, seen: { toby: true } })); assert.deepEqual([...earned(FEATS, s)], ['first', 'room-living']); });
test('two copies of a save become one, whichever side asks, and joining again changes nothing', () => {
  const base = { ...blank(), done: ['saucepan'], best: { saucepan: 1200 }, taught: true }, m = { ...base, done: ['saucepan', 'pantry'], best: { saucepan: 1300, pantry: 2700 }, seen: { toby: true }, feats: ['two'] }, t = { ...base, done: ['saucepan', 'some-later-fort'], best: { saucepan: 1250, 'some-later-fort': 9 }, feats: ['wind'], later: { news: 1 } };
  const both = (b: any, x: any, y: any) => withFeats(join(b, x, y), x, y), a = both(base, m, t);
  assert.deepEqual(a.done, ['pantry', 'saucepan', 'some-later-fort']); assert.deepEqual(a.best, { pantry: 2700, saucepan: 1300, 'some-later-fort': 9 }); assert.deepEqual(a.feats, ['two', 'wind']); assert.deepEqual(a.later, { news: 1 });
  assert.equal(plain(a), plain(both(base, t, m))); assert.equal(plain(both(base, a, t)), plain(a)); assert.equal(plain(both(a, a, a)), plain(a)); assert.equal(plain(both(null, blank(), t)), plain(both(null, t, blank())));
  const { later: _, ...known } = a; assert.deepEqual(read(JSON.stringify(a)), known);
});
test('every special challenge can be met, and is met only by what it says', () => {
  const ids = new Set<string>();
  const play = (no: number, seed: number) => {
    const g = newGame(no), d = new Deeds(), did = new Set<string>();
    for (const [x, y, tap, pick, after] of playWithCats(no, seed, true, 3).list) { if (g.phase !== 'aim') break; choose(g, pick ?? 0); wait(g, after ?? 0); g.events.length = 0; if (!launch(g, { x, y })) break; for (let i = 0; g.phase === 'fly' && i < LAST + 5; i++) { if (i === tap) trick(g); step(g); for (const e of g.events.splice(0)) for (const id of d.hear(g, e)) did.add(id); } }
    if (did.has('one-cat')) assert.equal(g.shots, 1); if (did.has('tidy')) assert.equal(g.broken, 0); if (did.has('sweep')) assert.ok(g.broken >= 7); if (did.has('wind')) assert.ok(g.level.wind); if (did.has('vacuum')) assert.ok(g.level.vac); if (did.has('bounce')) assert.equal(g.level.room, 'bedroom');
    for (const id of did) ids.add(id);
  };
  for (const no of [2, 4, 7, 21, 25, 31, 41, 43]) for (let s = 0; s < 14; s++) play(no, s * 77 + no);
  assert.deepEqual([...ids].sort(), FEATS.list.filter(f => f.special && f.id !== 'one-more').map(f => f.id).sort());
});
