// Automatic players, used by the tests and by scripts/balance.ts.
import { HEROES, HERO_IDS } from '../src/data.ts';
import type { HeroId } from '../src/data.ts';
import * as S from '../src/sim.ts';
import { MAPS } from '../src/maps.ts';
import { nearest } from '../src/path.ts';

export type Plan = { name: string; build: HeroId[]; branch?: Partial<Record<HeroId, 0 | 1>>; spells?: boolean };
/** Three ways a sensible person might play. Heroes not unlocked yet are skipped. */
export const PLANS: Plan[] = [
  { name: 'Balanced party', build: ['wizard', 'fighter', 'ranger', 'cleric', 'rogue', 'druid', 'paladin', 'wizard', 'bard', 'barbarian', 'ranger', 'monk', 'conjurer'], branch: { wizard: 0, ranger: 1, cleric: 1, fighter: 0 } },
  { name: 'Claws up close', build: ['fighter', 'ranger', 'barbarian', 'rogue', 'cleric', 'paladin', 'bard', 'ranger', 'monk', 'fighter', 'barbarian', 'rogue', 'druid'], branch: { fighter: 0, barbarian: 1, rogue: 0, ranger: 1, cleric: 0, monk: 0 } },
  { name: 'Magic and tricks', build: ['wizard', 'ranger', 'druid', 'conjurer', 'cleric', 'wizard', 'artificer', 'monk', 'ranger', 'bard', 'fighter', 'conjurer', 'druid'], branch: { wizard: 1, druid: 0, conjurer: 0, monk: 0, bard: 1, ranger: 0, cleric: 1 } },
];
export const only = (id: HeroId, branch: 0 | 1 = 0): Plan => ({ name: `Only ${HEROES[id].job}`, build: Array(12).fill(id), branch: { [id]: branch } });
const cover = (g: S.Battle, x: number, y: number, r: number, near = 0) => { const d = (q: { x: number; y: number }) => Math.hypot(q.x - x, q.y - y); return g.paths.reduce((n, p) => n + p.pts.filter((q, i) => d(q) < r && d(q) >= near && !(g.map.tunnel && i * 4 > g.map.tunnel[0] && i * 4 < g.map.tunnel[1])).length, 0); };
export function bestSpot(g: S.Battle, cls: HeroId): number {
  let best = -1, value = -1e9;
  g.map.spots.forEach(([x, y], i) => {
    if (S.heroAt(g, i) || S.buried(g, i) && g.coins < S.price(g, cls) + S.DIG) return;
    const st = HEROES[cls].levels[1], r = S.reach(g.map, i, st.range), k = S.spotKind(g.map, i);
    let v = cover(g, x, y, r, st.near) * (S.buried(g, i) ? 0.85 : 1) * (k === 'moon' ? 1.25 : k === 'sun' ? 1.2 : k === 'catnip' ? 1.3 : 1);
    if (cls === 'barbarian' && g.heroes.some(h => h.cls === 'fighter' && Math.hypot(h.px - x, h.py - y) < 70)) v *= 1.3;
    if (cls === 'rogue' && g.heroes.some(h => ['druid', 'monk'].includes(h.cls) && Math.hypot(h.px - x, h.py - y) < 110)) v *= 1.3;
    if (cls === 'bard') v = v * 0.2 + 30 * g.heroes.filter(h => Math.hypot(h.x - x, h.y - y) < r).length;
    if (cls === 'cleric') v += 6 * g.heroes.filter(h => Math.hypot(h.x - x, h.y - y) < r).length;
    if (cls === 'fighter') { const n = g.paths.map(p => ({ ...nearest(p, x, y), len: p.len })).sort((a, b) => a.d - b.d)[0]; v = -Math.abs(n.s / n.len - 0.55) * 60 + 8 * g.heroes.filter(h => Math.hypot(h.x - x, h.y - y) < 120).length; }
    if (v > value) { value = v; best = i; }
  });
  return best;
}
/** Digs first if that is where the cat should sit. */
export function settleIn(g: S.Battle, cls: HeroId) { const i = bestSpot(g, cls); if (i < 0) return null; if (S.buried(g, i)) S.dig(g, i); return S.place(g, i, cls); }
const roll = (seed: number) => () => (seed = seed * 48271 % 2147483647) / 2147483647;
export type Result = { notes: S.Notes; won: boolean; lives: number; wave: number; heroes: S.HeroUnit[]; minutes: number };
export function run(mapId: number, plan: Plan, seed = 1, opts: { endless?: boolean; stopAt?: number; level?: number } = {}): Result {
  const g = S.newBattle(mapId, seed, opts.endless, opts.level), list = plan.build.filter(c => HEROES[c].from <= mapId);
  while (!g.over && g.wave < (opts.stopAt ?? 1e9) && g.t < 5000) {
    for (let guard = 0; guard < 30; guard++) { // shop
      const n = g.heroes.length, want = Math.min(list.length, g.map.spots.length, 3 + Math.floor(g.wave * 0.75)), up = g.heroes.filter(h => h.level < 4).sort((a, b) => Number(a.level > 1) - Number(b.level > 1) || a.id - b.id)[0];
      if (n < want) { if (!settleIn(g, list[n])) break; }
      else if (up) { if (!S.upgrade(g, up, plan.branch?.[up.cls] ?? 0)) break; }
      else if (n < Math.min(list.length, g.map.spots.length)) { if (!settleIn(g, list[n])) break; }
      else break;
    }
    if (!g.foes.length && !g.queue.length) S.startWave(g);
    if (plan.spells !== false && g.foes.length) {
      if (g.spells.storm <= 0) for (const e of g.foes) if (!e.under && (e.foe.boss || e.s > g.paths[e.way].len * 0.6) && (e.foe.boss || g.foes.filter(o => Math.hypot(o.x - e.x, o.y - e.y) < 60).length > 2)) { S.cast(g, 'storm', e.x, e.y); break; }
      if (g.spells.yawn <= 0 && g.foes.some(e => e.s > g.paths[e.way].len * 0.85)) S.cast(g, 'yawn');
    }
    for (let i = 0; i < 30 && !g.over; i++) { S.step(g); g.events.length = 0; }
  }
  return { notes: g.notes, won: g.over === 'won' || g.wave >= (opts.stopAt ?? 1e9), lives: g.lives, wave: g.wave, heroes: g.heroes, minutes: g.t / 60 };
}
/** Someone tapping without thinking: random heroes on random cushions, some upgrades, no abilities. */
export function careless(mapId: number, seed: number, level = 1): Result {
  const g = S.newBattle(mapId, seed, false, level), r = roll(seed * 7919 + 3), open = HERO_IDS.filter(c => HEROES[c].from <= mapId);
  while (!g.over && g.t < 5000) {
    if (r() < 0.35) {
      const spot = Math.floor(r() * g.map.spots.length), h = S.heroAt(g, spot);
      if (S.buried(g, spot)) S.dig(g, spot); if (!h) S.place(g, spot, open[Math.floor(r() * open.length)]); else if (r() < 0.4) S.upgrade(g, h, r() < 0.5 ? 0 : 1);
    }
    if (!g.queue.length && (!g.foes.length ? r() < 0.4 : r() < 0.02)) S.startWave(g);
    for (let i = 0; i < 60 && !g.over; i++) { S.step(g); g.events.length = 0; }
  }
  return { notes: g.notes, won: g.over === 'won', lives: g.lives, wave: g.wave, heroes: g.heroes, minutes: g.t / 60 };
}
export const mapIds = MAPS.map(m => m.id);
/** The first twelve, and everything from the snow on. They are tested in different files, which run side by side. */
export const near = mapIds.filter(i => i <= 12), far = mapIds.filter(i => i > 12);
/** Two more parties, put together for the harder levels. */
export const LEVEL_PLANS: Plan[] = [...PLANS,
  { name: 'Quick paws (Alley)', build: ['wizard', 'rogue', 'ranger', 'druid', 'cleric', 'artificer', 'monk', 'bard', 'rogue', 'ranger', 'wizard', 'barbarian', 'monk'], branch: { druid: 1, monk: 1, rogue: 0, wizard: 1, ranger: 1, cleric: 1, bard: 0 } },
  { name: 'Hold and slow (Tiger)', build: ['wizard', 'ranger', 'fighter', 'cleric', 'druid', 'paladin', 'monk', 'bard', 'wizard', 'ranger', 'rogue', 'monk', 'cleric'], branch: { fighter: 0, paladin: 1, druid: 0, monk: 0, bard: 0, wizard: 0, ranger: 1, cleric: 1, rogue: 0 } },
];
