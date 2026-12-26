// A pretend player who makes sensible, not perfect, choices. Used by the pace script and the tests.
import * as S from '../src/sim.ts';
import { CATS, CAT_IDS, ITEMS, OPENS, WHOLE_LEVELS, itemMods, itemOf, places, sewCost } from '../src/data.ts';
import type { HeroId } from '../src/data.ts';
import { FOES } from '../src/foes.ts';
import { ODDS, TREE, dreamsFor, nodeCost } from '../src/dreams.ts';
import { blank, freshRun, joined, seats, since } from '../src/store.ts';
import type { Save } from '../src/store.ts';
export type Style = { name: string; session: number; gap: number; every: number; taps: number }; // minutes on, minutes off, seconds between looks, taps a second
export const STYLES: Style[] = [
  { name: 'active', session: 120, gap: 240, every: 15, taps: 2 }, { name: 'casual', session: 25, gap: 215, every: 40, taps: 0.2 }, { name: 'mostly away', session: 6, gap: 474, every: 20, taps: 0 }];
const frontal: HeroId[] = ['fighter', 'paladin', 'barbarian', 'monk'], backs: HeroId[] = ['cleric', 'artificer', 'wizard', 'conjurer', 'ranger', 'druid', 'bard', 'rogue'];
/** Tries the party on: a quick measure of how a line-up does on this floor. */
function setTeam(g: S.Game) {
  const s = g.s, size = places(s.deep), front = frontal.filter(c => joined(s.deep, c)).slice(0, size >= 5 ? 2 : 1), t = S.teamOf(s);
  const back = backs.filter(c => joined(s.deep, c)).slice(0, Math.min(3, size - front.length)); t.front = front; t.back = back;
  const worn: typeof t.worn = {}, taken = new Set<string>();
  for (const slot of [0, 1] as const) for (const id of [...back, ...front]) {
    const tank = front.includes(id), score = (i: string) => { const m = itemMods(itemOf(i)!, s.gear[i]); return tank ? (m.hp ?? 0) * 1.5 + (m.guard ?? 0) * 1.5 + (m.lure ?? 0) + (m.up ?? 0) + (m.regen ?? 0) * 40 + (m.atk ?? 0) * 0.3 : (m.atk ?? 0) + (m.rate ?? 0) + (m.crit ?? 0) + (m.power ?? 0) * 0.5 + (m.charge ?? 0) * 0.5 + (m.late ?? 0) * 0.6 + (m.ready ?? 0) * 0.3 + (m.echo ?? 0) * 0.6 + (m.hp ?? 0) * 0.3 + (m.heal ?? 0) * (id === 'cleric' ? 0.7 : 0); };
    const best = Object.keys(s.gear).filter(i => itemOf(i)!.slot === slot && !taken.has(i)).sort((a, b) => score(b) - score(a))[0];
    if (best && score(best) > 0) { taken.add(best); worn[id] = worn[id] ?? ['', '']; worn[id]![slot] = best; }
  }
  t.worn = worn; S.refresh(g);
}
export type Log = { naps: { at: number; floor: number }[]; areas: Record<number, [played: number, clock: number]>; opens: Record<string, number>; played: number; clock: number };
export function player(style: Style, seed = 3) {
  const s: Save = blank(seed), g = S.newGame(s), log: Log = { naps: [], areas: {}, opens: {}, played: 0, clock: 0 };
  let lastBest = 1, bestAt = 0, deep = 0, gears = '', perHour = 0;
  s.at = 1; since(s, 1); S.rest(g);
  function look() {
    if (s.deep > deep) {
      for (const o of OPENS) if (o.at > deep && o.at <= s.deep) log.opens[o.name] = log.played;
      for (const c of CAT_IDS) if (CATS[c].from > deep && CATS[c].from <= s.deep) log.opens[CATS[c].cat] = log.played;
      for (let a = 1; a <= 9; a++) if (s.deep > a * 12 && !log.areas[a]) log.areas[a] = [log.played, log.clock];
      deep = s.deep; setTeam(g);
    }
    const key = Object.keys(s.gear).join(); if (key !== gears) { gears = key; setTeam(g); }
    // Trains whoever is cheapest, the front a little ahead.
    for (let i = 0; i < 300; i++) { const id = g.cats.map(c => c.id).sort((a, b) => S.levelOf(s, a) - S.levelOf(s, b))[0]; if (!S.train(g, id)) break; }
    for (const c of g.cats) if (!s.picks[c.id]) { S.pickTrick(g, c.id, 0, 1); S.pickTrick(g, c.id, 1, 2); }
    if (S.opened(s, 'camp')) for (const id of S.friends(s).sort((a, b) => Object.values(FOES[b].friend.mods).reduce((x, y) => x + y, 0) - Object.values(FOES[a].friend.mods).reduce((x, y) => x + y, 0))) if (s.camp.length < seats(s.tree) && !s.camp.includes(id)) S.seat(g, id);
    const worn = Object.values(S.teamOf(s).worn).flat().filter(Boolean); if (S.opened(s, 'sew')) for (const id of worn.sort((a, b) => sewCost(itemOf(a)!, s.gear[a]) - sewCost(itemOf(b)!, s.gear[b]))) S.sew(g, id);
    const run = s.run; if (run.best > lastBest) { lastBest = run.best; bestAt = log.played + (log.clock - log.played) * 0.2; }
    const at = S.here(s); // stuck: earn in the pantry for a while, then try again
    if (S.opened(s, 'wings') && run.place === 'stairs' && at.stuck && at.held > 3) S.go(g, 'pantry'); else if (run.place !== 'stairs' && g.power > perHour * 1.12) { S.go(g, 'stairs'); S.retry(g); }
    if (run.place === 'stairs') perHour = g.power;
    // Naps when a nap would be worth a good part of what there is, and progress has slowed down.
    const quiet = log.played + (log.clock - log.played) * 0.2 - bestAt, odd = ODDS.find(o => S.opened(s, 'odd') && !s.done.includes(o.id) && (!o.after || s.ended) && s.naps > 3 && (s.deep > o.goal + 14 || s.ended));
    if (run.odd && quiet > 45) { S.nap(g); reset(); } else if (!run.odd && S.canNap(s) && quiet > 18 && (s.ended ? quiet > 45 : S.napWorth(g) >= Math.max(4, s.dreamt * 0.25))) { log.naps.push({ at: log.played, floor: run.best }); S.nap(g, odd?.id ?? null); reset(); }
    for (let i = 0; i < 40; i++) { const n = TREE.filter(n => S.canDream(s, n.id)).sort((a, b) => nodeCost(a, s.tree[a.id] ?? 0) - nodeCost(b, s.tree[b.id] ?? 0))[0]; if (!n || !S.dream(g, n.id)) break; }
  }
  const reset = () => { lastBest = 1; bestAt = log.played + (log.clock - log.played) * 0.2; };
  /** Goes on until `done`, or for this many hours of play. */
  function play(hours: number, done: () => boolean = () => s.ended) {
    const end = log.played + hours * 60;
    while (log.played < end && !done()) {
      for (let t = 0; t < style.session * 60 && !done(); t += style.every) {
        look(); let taps = 0;
        for (let i = 0; i < style.every * 10; i++) { S.step(g); taps += style.taps / 10; if (taps >= 1) { taps--; const f = g.foes.find(f => !f.gone); if (f) S.boop(g, f.key); } }
        log.played += style.every / 60; log.clock += style.every / 60;
      }
      if (!done()) { look(); S.away(g, Math.min(24 * 3600, style.gap * 60) * S.awayRate(s)); log.clock += style.gap; }
    }
    return log;
  }
  return { g, s, log, play, look };
}
export { ITEMS, WHOLE_LEVELS, dreamsFor, freshRun };
