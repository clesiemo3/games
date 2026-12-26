import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../src/sim.ts';
import { FOES, FOE_IDS, HEROES, HERO_IDS, LIVES, starsFor } from '../src/data.ts';
import { MAPS, W, H, endlessWave, readWave } from '../src/maps.ts';
import { nearest } from '../src/path.ts';
import { blank, opened, read } from '../src/store.ts';

const go = (g: S.Battle, sec: number) => { for (let i = 0; i < sec * 60 && !g.over; i++) S.step(g); };
const rich = (map: number, seed = 1) => { const g = S.newBattle(map, seed); g.coins = 1e6; return g; };

test('maps: cushions clear of the path, far enough apart to tap, everything introduced in order', () => {
  assert.equal(MAPS.length, 27); assert.equal(new Set(MAPS.map(m => m.region)).size, 6); assert.ok(MAPS.every((m, i) => m.id === i + 1));
  for (const m of MAPS) {
    const paths = S.pathsOf(m), end = paths[0].pts.at(-1)!;
    m.spots.forEach(([x, y], i) => {
      assert.ok(x >= 30 && x <= W - 30 && y >= 30 && y <= H - 25, `map ${m.id} cushion ${i} near the edge`);
      const doors = m.hides === 'doors' ? m.tunnel! : undefined, gone = (n: number) => !!doors && n * 4 > doors[0] && n * 4 < doors[1]; // nothing is drawn between two doors
      for (const p of paths) assert.ok(nearest(p, x, y, doors).d > 38, `map ${m.id} cushion ${i} on the path`);
      // The drawing counts too, not only its middle: a cushion, or the foot of a cat tree, may cover just the edge of a path or tunnel.
      const boxes = [[27, -14, 14]]; if (S.spotKind(m, i) === 'perch') boxes.push([18, 14, 26]);
      paths.forEach((p, k) => p.pts.forEach((q, n) => {
        if (gone(n)) return;
        const half = m.hides !== 'doors' && m.tunnel && !k && n * 4 > m.tunnel[0] && n * 4 < m.tunnel[1] ? 30 : 22.5;
        for (const [w, top, foot] of boxes) assert.ok(Math.hypot(Math.max(Math.abs(q.x - x) - w, 0), Math.max(y + top - q.y, 0, q.y - y - foot)) > half - 8, `map ${m.id} cushion ${i} covers the path`);
      }));
      m.spots.slice(i + 1).forEach(([a, b], j) => assert.ok(Math.hypot(a - x, b - y) >= 56, `map ${m.id} cushions ${i} and ${i + 1 + j} too close`));
    });
    const g = S.newBattle(m.id); for (const [x, y] of m.spots) { const at = S.postOf(g, x, y), left = paths[at.way].len - at.post; assert.ok(left > S.GATE + 20 && !(m.tunnel && at.post > m.tunnel[0] && at.post < m.tunnel[1]), `map ${m.id}: a blocker stands inside a tunnel`); }
    for (const p of paths) assert.ok(Math.hypot(p.pts.at(-1)!.x - end.x, p.pts.at(-1)!.y - end.y) < 8.1, 'every way ends at the keep');
    m.waves.forEach((w, n) => { const list = readWave(w, paths.length); assert.ok(list.length > 0); for (const s of list) assert.ok(FOES[s.foe].from <= m.id, `map ${m.id} wave ${n + 1} has ${s.foe} too soon`); });
    if (m.id > 1) assert.ok(HERO_IDS.some(h => HEROES[h].from === m.id) || FOE_IDS.some(f => FOES[f].from === m.id) || m.id > 8, `map ${m.id} brings nothing new`);
  }
  for (let n = 0; n < 60; n++) for (const r of [0, 3, 4, 5]) assert.ok(readWave(endlessWave(n, r), 1).every(s => FOES[s.foe].from <= [12, 12, 12, 17, 22, 27][r]) && readWave(endlessWave(n, r), 1).length > 0);
});

test('the same seed plays out the same way', () => {
  const play = () => { const g = rich(8, 5); S.place(g, 0, 'wizard'); S.place(g, 1, 'ranger'); S.startWave(g); go(g, 40); return [g.coins, g.lives, g.rnd, g.foes.length]; };
  assert.deepEqual(play(), play());
});

test('shopping: prices, levels, specialties, selling and moving', () => {
  const g = rich(8); const first = S.price(g, 'wizard'), h = S.place(g, 0, 'wizard')!;
  assert.ok(S.price(g, 'wizard') > first, 'a second wizard costs more'); assert.equal(S.place(g, 0, 'ranger'), null, 'taken'); assert.equal(S.place(g, 99, 'ranger'), null);
  assert.equal(S.refund(g, h), h.spent, 'full refund before the wave');
  for (let i = 0; i < 3; i++) assert.ok(S.upgrade(g, h, 1)); assert.equal(S.upgrade(g, h), false); assert.deepEqual([h.level, h.branch, S.stats(h).chain], [4, 1, 6]);
  S.startWave(g); go(g, 3); assert.equal(S.refund(g, h), Math.floor(h.spent * 0.8));
  assert.ok(S.move(g, h, 3)); assert.equal(h.spot, 3); assert.ok(h.settle > 0);
  const before = g.coins, back = S.refund(g, h); S.sell(g, h); assert.equal(g.coins, before + back); assert.equal(g.heroes.length, 0);
  g.coins = 10; assert.equal(S.place(g, 0, 'wizard'), null, 'no money, no cat'); assert.equal(g.coins, 10);
});

test('each hero does its own job', () => {
  const send2 = (g: S.Battle, foe: string, s: number) => { g.queue = [{ t: 0, foe: foe as never, way: 0, at: 0, wave: 0 }]; S.step(g); const e = g.foes.at(-1)!; e.s = s; return e; };
  const at = (g: S.Battle, foe: string, s: number, hp = 1e5) => { S.startWave(g); g.queue = [{ t: 0, foe: foe as never, way: 0, at: 0, wave: 0 }]; S.step(g); const e = g.foes.at(-1)!; e.s = s; e.hp = e.max = hp; return e; };
  const by = (cls: 'rogue' | 'barbarian', pal: 'fighter' | 'druid' | null, foe: string, out = 0) => { const b = rich(8, 3), t = S.place(b, 0, pal ?? 'fighter')!, next = b.map.spots.map(([x, y], i) => ({ i, d: Math.hypot(x - t.px, y - t.py) })).filter(o => o.i).sort((p, q) => p.d - q.d)[0].i; if (!pal) S.sell(b, t); const w = S.place(b, next, cls)!, R = S.reach(b.map, w.spot, S.stats(w).range), f = at(b, foe, w.post); let s = w.post; S.step(b); f.s = s; while (out && Math.hypot(f.x - w.x, f.y - w.y) < R * out) { s++; f.s = s; f.held = 0; S.step(b); } w.tally = 0; for (let i = 0; i < 90; i++) { f.s = s; f.held = 0; S.step(b); } return w.tally > 0; };
  assert.ok(!by('rogue', null, 'pigeon')); assert.ok(!by('rogue', 'fighter', 'pigeon')); assert.ok(by('rogue', 'druid', 'pigeon'), 'a Rogue reaches flyers next to a Druid'); assert.ok(!by('barbarian', 'fighter', 'pigeon'));
  assert.ok(!by('barbarian', null, 'cucumber', 1.08)); assert.ok(by('barbarian', 'fighter', 'cucumber', 1.08), 'a Barbarian spins wider next to a Fighter');
  let g = rich(6), h = S.place(g, 0, 'fighter')!; let e = at(g, 'cucumber', h.post - 40); go(g, 4); assert.equal(e.held, h.id, 'the fighter holds'); assert.ok(h.stamina < S.stats(h).stamina!);
  S.upgrade(g, h); const pair = [0, 6].map(d => { const f = send2(g, 'cucumber', h.post - 10 - d); f.hp = f.max = 1e5; return f; }); go(g, 3); assert.ok(pair.every(f => f.held === h.id && f.hp < f.max), 'and bonks everyone held');
  const zap = (held: boolean) => { const b = rich(6), t = S.place(b, 0, 'fighter')!, next = b.map.spots.map(([x, y], i) => ({ i, d: Math.hypot(x - t.px, y - t.py) })).filter(o => o.i).sort((p, q) => p.d - q.d)[0].i, w = S.place(b, next, 'ranger')!, f = at(b, 'cucumber', t.post); t.settle = 0; t.stun = 99; f.stun = 99; if (held) { f.held = t.id; f.open = S.stats(t).open; } b.rnd = 5; let hp = 0; for (let i = 0; i < 300 && !hp; i++) { S.step(b); hp = f.max - f.hp; } assert.ok(w.tally > 0); return hp; };
  assert.equal((zap(true) / zap(false)).toFixed(3), '1.200', 'friends hit a held enemy harder');
  g = rich(8, 3); S.place(g, 0, 'bard'); e = at(g, 'cucumber', g.heroes[0].post); e.wild = true; go(g, 4); assert.ok(!e.wild, 'a note ends zoomies');
  g = rich(6); h = S.place(g, 0, 'fighter')!; e = at(g, 'pigeon', h.post - 40); go(g, 4); assert.ok(e.s > h.post, 'pigeons fly over');
  g = rich(6); h = S.place(g, 0, 'fighter')!; e = at(g, 'laser', h.post - 40); go(g, 3); assert.ok(e.s > h.post, 'laser dots slip past');
  g = rich(6); h = S.place(g, 0, 'druid')!; e = at(g, 'cucumber', h.post - 30); go(g, 2); assert.ok(e.slow > 0.3, 'the druid slows');
  g = rich(8); h = S.place(g, 0, 'monk')!; e = at(g, 'cucumber', h.post); let s = e.s, back = 0; for (let i = 0; i < 90; i++) { S.step(g); back = Math.max(back, s - e.s); s = e.s; } assert.ok(back > 20, 'the monk pushes back');
  g = rich(3); h = S.place(g, 0, 'cleric')!; e = at(g, 'cucumber', h.post - 10); go(g, 1.5); assert.ok(e.mark > 0.2, 'the cleric marks');
  g = rich(7); h = S.place(g, 0, 'conjurer')!; e = at(g, 'cucumber', h.post - 20); go(g, 4); assert.ok(e.hp < e.max, 'mice bump');
  const speed = (bard: boolean) => { const b = rich(6); const w = S.place(b, 9, 'wizard')!; if (bard) S.place(b, 1, 'bard'); const f = at(b, 'cucumber', w.post - 60); go(b, 6); return w.tally + f.hp * 0; }; assert.ok(speed(true) > speed(false) * 1.1, 'the bard speeds friends up');
  g = rich(5); h = S.place(g, 0, 'ranger')!; e = at(g, 'squirrel', h.post - 80); go(g, 0.7); assert.ok(e.seen, 'the ranger spots sneaks from afar');
  g = rich(5); h = S.place(g, 0, 'wizard')!; e = at(g, 'squirrel', h.post - 80); go(g, 0.7); assert.ok(!e.seen, 'the wizard does not');
  g = rich(4); h = S.place(g, 0, 'barbarian')!; e = at(g, 'cucumber', h.post); const e2 = { ...e, id: 999 }; g.foes.push(e2); go(g, 1); assert.ok(e.hp < e.max && e2.hp < e2.max, 'the barbarian hits everyone near');
  const vac = (cls: 'rogue' | 'ranger') => { const b = rich(3), k = S.place(b, 0, cls)!, f = at(b, 'vacuum', k.post); S.step(b); go(b, 1.2); return k.tally / S.stats(k).dmg / 1; }; assert.ok(vac('rogue') > vac('ranger'), 'armour does not stop the rogue');
});

test('abilities, early bonus, life won back, and losing', () => {
  let g = rich(4); assert.ok(S.cast(g, 'yawn')); assert.equal(S.cast(g, 'yawn'), false, 'needs a rest');
  g = rich(1); assert.equal(S.earlyBonus(g), 0); S.startWave(g); assert.equal(S.canStart(g), false, 'not while they are still arriving'); go(g, 8); assert.ok(S.canStart(g)); const early = S.earlyBonus(g); assert.ok(early > 0); go(g, 5); assert.ok(S.earlyBonus(g) < early);
  g = S.newBattle(1, 1); while (!g.over) { S.startWave(g); go(g, 5); } assert.equal(g.over, 'lost'); assert.equal(g.lives, 0);
  g = rich(3); g.lives = 5; const l = S.place(g, 0, 'cleric')!; while (l.level < 4) S.upgrade(g, l, 0); for (const s of [1, 2, 4]) { const w = S.place(g, s, 'wizard')!; while (w.level < 4) S.upgrade(g, w, 0); } for (let i = 0; i < 2; i++) { S.startWave(g); go(g, 60); } assert.equal(g.lives, 6);
  assert.deepEqual([9, 8, 7, 5, 4, 1, 0].map(starsFor), [3, 3, 2, 2, 1, 1, 0]);
});

test('a battle can be put away and taken out again', () => {
  const old = S.pack(rich(8, 9)); delete old.notes; assert.deepEqual(S.unpack(old)!.notes, { most: 99, magic: 1, casts: 99, early: 0 }, 'an older battle earns no special achievement');
  const snow = rich(13); assert.equal(S.place(snow, 0, 'wizard'), null, 'under the snow'); assert.ok(S.dig(snow, 0)); assert.equal(S.dig(snow, 0), false); assert.ok(S.place(snow, 0, 'wizard')); snow.coins = 5; assert.deepEqual(S.pack(S.unpack(S.pack(snow))!), S.pack(snow)); assert.equal(S.unpack({ ...S.pack(snow), dug: [] }), null); assert.equal(S.unpack({ ...S.pack(snow), dug: [3] }), null);
  const g = rich(8, 9); S.place(g, 2, 'wizard'); const f = S.place(g, 3, 'fighter')!; while (f.level < 4) S.upgrade(g, f, 1); g.coins = 321; g.wave = 4; g.lives = 7;
  const b = S.unpack(JSON.parse(JSON.stringify(S.pack(g))))!; assert.deepEqual(S.pack(b), S.pack(g));
  for (const bad of [null, 5, {}, { ...S.pack(g), map: 99 }, { ...S.pack(g), lives: 0 }, { ...S.pack(g), wave: 400 }, { ...S.pack(g), coins: 'lots' }, { ...S.pack(g), heroes: [['dragon', 0, 1, -1, 5]] }, { ...S.pack(g), heroes: [['toString', 0, 1, -1, 5]] }, { ...S.pack(g), heroes: [['wizard', 0, 1, -1, 5], ['wizard', 0, 1, -1, 5]] }, { ...S.pack(g), heroes: [null] }]) assert.equal(S.unpack(bad), null);
});

test('damaged and older saves still open', () => {
  for (const text of [null, '', '{', '[]', '"hi"', '7', '{"stars":7}', '{"stars":{"1":"x","99":3},"met":3,"battle":{"map":1}}']) assert.deepEqual(read(text), blank());
  const s = read(JSON.stringify({ stars: { 1: 3, 2: 9, 3: -1, 50: 2 }, sound: false, speed: 7, battle: { map: 2, heroes: 'x' } }));
  assert.deepEqual(s.stars, { 1: 3, 2: 3 }); assert.equal(s.sound, false); assert.equal(s.speed, 1); assert.equal(s.battle, null); assert.equal(opened(s), 3); assert.equal(LIVES, 9);
});

test('reach: the lit path is exactly where the battle lets a cat hit', () => {
  for (const m of [3, 7, 11, 16, 24]) for (const cls of ['rogue', 'wizard', 'artificer'] as const) for (let spot = 0; spot < MAPS[m - 1].spots.length; spot++) {
    const g = rich(m); if (S.buried(g, spot)) S.dig(g, spot); const h = S.place(g, spot, cls)!, lit = S.covered(g, cls, spot, S.stats(h).range); h.settle = 0; g.map = { ...g.map, wind: false };
    S.startWave(g); while (!g.foes.length) S.step(g); const e = g.foes[0]; g.queue = []; e.foe = { ...e.foe, speed: 0, fly: false, sneaky: false }; e.seen = true; e.max = e.hp = 1e9;
    for (let i = 5; i < lit[0].length - 3; i += 7) for (const lane of [-S.LANE, 0, S.LANE]) {
      e.s = i * 4; e.lane = lane; e.stun = 0; h.cd = 0; g.shots = []; g.events = []; g.foes = [e]; S.step(g); g.foes = [e];
      h.cd = 0; g.events = []; S.step(g); const hit = g.events.some(v => v.k === 'attack'), share = lit[0][i];
      if (share === 1) assert.ok(hit, `map ${m} ${cls} ${spot}: bright but safe at ${i}`); if (share === 0) assert.ok(!hit, `map ${m} ${cls} ${spot}: dark but hit at ${i}`);
    }
  }
});

test('reach: a cat that barely reaches the path says so', () => {
  const g = rich(3); assert.ok(S.lowReach(g, 'rogue', 0)); assert.ok(!S.lowReach(g, 'wizard', 0)); assert.ok(!S.lowReach(g, 'rogue', 9));
  for (const m of MAPS) { const b = rich(m.id); m.spots.forEach((_, i) => { assert.ok(!S.lowReach(b, 'fighter', i)); assert.ok(HERO_IDS.some(c => c !== 'fighter' && !S.lowReach(b, c, i)), `map ${m.id} cushion ${i} suits nobody`); }); }
});

test('reach: toy mice hit enemies on the lit path and nowhere else', () => {
  for (const [m, spot] of [[5, 7], [3, 0]]) {
    const g = rich(m), h = S.place(g, spot, 'conjurer')!, lit = S.covered(g, 'conjurer', spot, S.stats(h).range); S.startWave(g); while (!g.foes.length) S.step(g); const first = g.foes[0]; g.queue = [];
    lit.forEach((path, way) => { for (let i = 8; i < path.length - 3; i += 9) {
      const e = { ...first, way, s: i * 4, lane: 0, stun: 0, seen: true, hp: 1e9, max: 1e9, foe: { ...first.foe, speed: 0, fly: false, sneaky: false } }; g.foes = [e]; g.mice = []; h.cd = 0; h.settle = 0;
      for (let k = 0; k < 60 * 6 && e.hp === 1e9; k++) S.step(g);
      const near = path.slice(Math.max(0, i - 6), i + 7), hit = e.hp < 1e9; // a mouse is wide: 20 to either side
      if (path[i]) assert.ok(hit, `map ${m}, way ${way}: lit but safe at ${i}`); else if (!near.some(Boolean)) assert.ok(!hit, `map ${m}, way ${way}: dark but hit at ${i}`);
    } });
  }
});
