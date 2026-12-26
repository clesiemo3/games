// Automatic players. They see what a person sees and move no faster than a thumb.
import { BOSSES, STEP, noPerks, noUpgrades, upgradeCost, UPGRADE_IDS } from '../src/data.ts';
import type { Perks, Upgrades } from '../src/data.ts';
import { rng } from '../src/rng.ts';
import type { Rng } from '../src/rng.ts';
import { Sim, squadRadius, clamp, throughGate } from '../src/sim.ts';
import type { Course, Gate } from '../src/sim.ts';

export type Player = (s: Sim, r: Rng) => number | null;
/** Rough value of a gate as a share of what the squad has now. `read` is how the number looks at a glance: 1 is exact. */
const worth = (g: Gate, s: Sim, read = 1): number => {
  const n = Math.max(1, s.squad), one = (op: Gate['op'], v: number) => (op === 'add' ? Math.max(-n, v) / n : op === 'mul' ? v - 1 : op === 'div' ? 1 / v - 1 : op === 'spread' ? 0.3 : op === 'star' ? (s.level < 3 ? 0.3 : 0) : v / 100);
  if (g.wrap) return 0.25; // a parcel: could be anything
  return one(g.op, g.v) * read + (g.also ? one(g.also.op, g.also.v) : 0);
};
/** Dodges marked ground, takes the better gate, breaks a crate if there is time, otherwise faces the nearest danger. `mind` holds its flaws. */
function think(s: Sim, r: Rng, mind: { slips: number; misread: number; shake: number }): number {
  if (r() < mind.slips) return (r() * 2 - 1) * 4;
  const near = squadRadius(s.squad), dps = s.strength;
  const urgent = s.strips.filter(k => k.t < 1.2 && k.t <= k.warn);
  const foes = s.foes.items.slice(0, s.foes.n), g = s.gates.find(k => !k.used && k.z > 0), token = s.tokens.find(t => t.z > 0);
  // How a gate reads stays the same while it is in view, so a mistake is a real mistake and not a flicker.
  const value = g && g.z < 34 ? g.gates.map((k, i) => {
    const soon = k.cap === undefined ? k : { ...k, v: Math.min(k.cap, k.v + Math.max(0, (g.z - 2) / 7) * s.fireRate * (k.op === 'add' ? 0.45 : 0.9)) };
    const glance = Math.sin((k.home * 91 + i * 17 + s.gates.length * 5 + Math.round(g.z + s.dist)) * 12.9898) * mind.misread;
    return worth(soon, s, 1 + glance);
  }) : [];
  let best = s.x, bestScore = -1e9;
  for (let x = -4; x <= 4; x += 0.5) {
    let score = -Math.abs(x - s.x) * 0.12;
    for (const k of urgent) if (Math.abs(x - k.x) < k.w + near * 0.9) score -= 60;
    for (const b of s.balls.items.slice(0, s.balls.n)) if (b.z < 14 && Math.abs(b.x + b.vx * (b.z / -b.vz) - x) < near + b.r) score -= 14;
    if (g && g.z < 34) {
      const i = throughGate(g, x), k = g.gates[i];
      if (k?.wrap && g.z > 8) score += 7; // opens a parcel while there is still time to leave it
      if (k) score += value[i]! * (g.z < 12 ? 60 : 9) - (g.z < 12 ? Math.abs(x - k.x) * 3 : 0);
    }
    for (const p of s.spills) if (p.z < 9 && p.z + p.len > -0.5 && Math.abs(x - p.x) < p.half + near * 0.6) score -= p.z < 4 ? 30 : 12;
    if (token && token.z < 14 && Math.abs(token.x - x) < near + 0.4) score += 18;
    let danger = 0;
    for (const f of foes) if (f.z < 38) {
      const w = (f.kind === 'brute' ? 8 : f.kind === 'jack' || f.kind === 'roller' ? 4 : f.kind === 'fuse' || f.kind === 'tinker' || f.kind === 'thief' ? 3 : 1) * (f.z < 12 ? 3 : f.z < 22 ? 1.6 : 0.7);
      if (Math.abs(f.x - x) < near + f.r) danger += w;
    }
    score += Math.min(12, danger * 0.7);
    for (const c of s.crates) {
      const over = Math.abs(c.x - x) < c.half + near * 0.3, time = (c.z - 1.5) / 7;
      if (c.z < 38 && over && c.hp / dps < time * 0.85) score += c.reward.kind === 'coins' ? 7 : 9;
      if (c.z < 7 && c.z > -1 && Math.abs(c.x - x) < c.half + near * 0.7 + 0.2 && c.hp / dps > time * 0.6) score -= 40;
    }
    if (s.boss && Math.abs(s.boss.x - x) < BOSSES[s.boss.id].r) score += 8;
    if (score > bestScore) { bestScore = score; best = x; }
  }
  return best + ((r() + r() + r()) / 1.5 - 1) * mind.shake;
}
/** Reads every number exactly. */
export const sensible: Player = (s, r) => think(s, r, { slips: 0.05, misread: 0, shake: 0.35 });
/** Someone playing on a sofa: misjudges numbers by up to two thirds, drifts off the spot it aims for, looks away now and then, and reacts late (see play). */
export const human: Player = (s, r) => (r() < 0.12 ? null : think(s, r, { slips: 0.05, misread: 0.65, shake: 1.1 }));
export const still: Player = () => null;
/** Careless: slides about without looking. */
export const careless: Player = (_s, r) => (r() < 0.35 ? (r() * 2 - 1) * 4 : null);

export function play(course: Course, up: Upgrades, seed: number, player: Player, limit = 400, each?: (s: Sim) => void, perks: Perks = noPerks()): Sim {
  const s = new Sim(course, up, seed, perks), r = rng(seed * 31 + 7);
  const late = player === human ? [27, 9] as const : [15, 14] as const; // steps between decisions, units a second
  let want = 0, decided = 0;
  for (let i = 0; s.state === 'run' && i < limit / STEP; i++) {
    // Decides four times a second and acts on it a quarter of a second later; the human-like one takes nearly half a second for each.
    if (i % late[0] === 0) { want = decided; decided = player(s, r) ?? decided; if (s.stampable && s.stampable.z < 26 && Math.max(...s.stampable.gates.map(g => worth(g, s))) < 0.4) s.stamp(); }
    s.target += clamp(want - s.target, -late[1] * STEP, late[1] * STEP);
    s.step(); each?.(s); s.news.length = 0;
  }
  return s;
}
/** Buys the cheapest upgrade it can afford until the coins run out. */
export function shop(purse: number, up: Upgrades): number {
  for (;;) {
    const id = [...UPGRADE_IDS].sort((a, b) => upgradeCost(up[a]) - upgradeCost(up[b]))[0]!;
    if (upgradeCost(up[id]) > purse) return purse;
    purse -= upgradeCost(up[id]); up[id]++;
  }
}
/** What someone owns on reaching each stage after winning every earlier one exactly once: no repeats, no grinding. */
export function normalUpgrades(coinsFor: (stage: number) => number, count: number): Upgrades[] {
  const up = noUpgrades(), list: Upgrades[] = [];
  for (let i = 0, purse = 0; i < count; i++) { list.push({ ...up }); purse = shop(purse + coinsFor(i), up); }
  return list;
}
