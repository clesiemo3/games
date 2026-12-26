// The whole battle, with no drawing and no clock of its own: step(g) moves it on by one 60th of a second.
import { CROWD, FOES, HAT, HEROES, LEVELS, SPELLS, UP } from './data.ts';
import type { Foe, FoeId, HeroId, SpellId, Stats } from './data.ts';
import { MAPS, readWave, waveText } from './maps.ts';
import type { GameMap, Spawn, SpotKind } from './maps.ts';
import { nearest, pointAt, smooth, STEP } from './path.ts';
import type { Path } from './path.ts';

export const DT = 1 / 60;
/** Any hero notices a sneaky enemy this close. */
export const NOSE = 54;
export type HeroUnit = {
  id: number; cls: HeroId; spot: number; level: number; branch: -1 | 0 | 1; spent: number; bought: number;
  x: number; y: number; cd: number; settle: number; stun: number; /** Seconds of ink left: half as fast. */ inked: number; /** Shown as ice, not as a fright. */ cold: boolean;
  way: number; post: number; px: number; py: number; stamina: number; napping: number; // fighters: where they stand on the path
  aim: number; acted: number; lullAt: number; tally: number; beaten: number;
};
export type FoeUnit = {
  id: number; foe: Foe; way: number; s: number; lane: number; x: number; y: number; hp: number; max: number;
  slow: number; stun: number; /** Stopped by a yawn or a lullaby, not by a bump. */ asleep?: boolean; pushSafe: number; stunSafe: number; mark: number; markFor: number; held: number; open?: number; seen: boolean; ok: boolean; hiddenFor: number; next: number; dash: number; hitAt: number; under: boolean; gone: boolean;
  /** Harder levels: hits a cardboard hat still blocks, zoomies waiting to happen, a boss that has used its trick, and until when it shakes everything off. */ hat: number; zoom: boolean; wild: boolean; tricked: boolean; proof: number;
  /** How fast a snowball is rolling, bubbles that each stop one hit, until when it is puffed out after zoomies, and how often a boss has done its trick. */ roll: number; foam: number; tired: number; turns: number; scared?: Set<number>;
};
export type Shot = { id: number; kind: HeroId | 'spark'; from: HeroUnit; x: number; y: number; tx: number; ty: number; target: number; speed: number; dmg: number };
export type Patch = { x: number; y: number; r: number; left: number; slow: number; dps: number; root: number; caught: Set<number>; by: HeroUnit; ivy: boolean };
export type Mouse = { id: number; by: HeroUnit; way: number; s: number; end: number; power: number; max: number; bump: number; x: number; y: number; hits: Set<number> };
export type Event =
  | { k: 'attack'; h: HeroUnit } | { k: 'hit'; x: number; y: number; by: HeroId; crit: boolean; dmg: number } | { k: 'burst'; x: number; y: number; r: number; by: HeroId | 'storm' }
  | { k: 'zap'; pts: { x: number; y: number }[] } | { k: 'beat'; e: FoeUnit; coins: number } | { k: 'leak'; e: FoeUnit; lives: number } | { k: 'bark'; e: FoeUnit } | { k: 'snack'; e: FoeUnit } | { k: 'cloak'; e: FoeUnit }
  | { k: 'hat'; e: FoeUnit } | { k: 'zoom'; e: FoeUnit } | { k: 'call'; e: FoeUnit; shook: boolean }
  | { k: 'nap'; h: HeroUnit } | { k: 'wake'; h: HeroUnit } | { k: 'push'; x: number; y: number } | { k: 'lull'; h: HeroUnit; r: number } | { k: 'life'; h: HeroUnit } | { k: 'spin'; h: HeroUnit; r: number }
  | { k: 'cold' | 'ink' | 'splash'; e: FoeUnit; at: { x: number; y: number }[] } | { k: 'squawk' | 'ring' | 'foam' | 'tired'; e: FoeUnit } | { k: 'guard' | 'full'; h: HeroUnit } | { k: 'bake'; h: HeroUnit; coins: number } | { k: 'cast'; spell: SpellId; n: number } | { k: 'dig'; x: number; y: number } | { k: 'gate'; way: number }
  | { k: 'wave'; n: number } | { k: 'clear'; n: number; coins: number } | { k: 'yawn' } | { k: 'won' } | { k: 'lost' };
export type Battle = {
  map: GameMap; level: number; paths: Path[]; endless: boolean; sent: number; seed: number; rnd: number; t: number; ids: number;
  coins: number; lives: number; wave: number; /** waves started so far */ active: number[]; queue: (Spawn & { at: number; wave: number })[]; bonusUntil: number; cleared: number;
  heroes: HeroUnit[]; foes: FoeUnit[]; shots: Shot[]; patches: Patch[]; mice: Mouse[]; spells: Record<SpellId, number>; /** Cushions already dug out of the snow. */ dug: number[]; notes: Notes; over: '' | 'won' | 'lost'; events: Event[];
};

/** What the special achievements ask about this battle: the most cats at once, any magic at all, abilities used, waves started early. */
export type Notes = { most: number; magic: number; casts: number; early: number };
const cache = new Map<number, Path[]>();
export const pathsOf = (m: GameMap) => { let p = cache.get(m.id); if (!p) cache.set(m.id, p = m.ways.map(smooth)); return p; };
export function newBattle(mapId: number, seed = 1, endless = false, level = 1): Battle {
  const map = MAPS[mapId - 1];
  return { map, level, paths: pathsOf(map), endless, sent: 0, seed, rnd: (seed * 48271 + 11) % 2147483647 || 7, t: 0, ids: 1, coins: Math.round(map.coins * LEVELS[level].coins / 5) * 5, lives: LEVELS[level].lives, wave: 0, active: [], queue: [], bonusUntil: 0, cleared: 0,
    heroes: [], foes: [], shots: [], patches: [], mice: [], spells: { storm: 0, yawn: 0 }, dug: [], notes: { most: 0, magic: 0, casts: 0, early: 0 }, over: '', events: [] };
}
const rand = (g: Battle) => (g.rnd = g.rnd * 48271 % 2147483647) / 2147483647;
export const spotKind = (m: GameMap, spot: number): SpotKind => m.kinds?.[spot] ?? 'plain';
export const statsOf = (cls: HeroId, level: number, branch: number): Stats => (level > 3 ? HEROES[cls].specs[branch === 1 ? 1 : 0].stats : HEROES[cls].levels[level - 1]);
export const stats = (h: HeroUnit) => statsOf(h.cls, h.level, h.branch);
export const reach = (m: GameMap, spot: number, range: number) => { const k = spotKind(m, spot); return range * (k === 'perch' ? 1.25 : k === 'dim' ? 0.75 : 1); };
/** Digging out a cushion that lies under the snow. */
export const DIG = 40;
export const buried = (g: Battle, spot: number) => !!g.map.buried?.includes(spot) && !g.dug.includes(spot);
export function dig(g: Battle, spot: number): boolean {
  if (g.over || !buried(g, spot) || g.coins < DIG) return false;
  g.coins -= DIG; g.dug.push(spot); const [x, y] = g.map.spots[spot]; g.events.push({ k: 'dig', x, y }); return true;
}
/** Which ways in are used by this wave, counted from 0: gates open later, and the tide covers one way at a time. */
export const waysAt = (m: GameMap, wave: number): number[] => { const all = m.ways.map((_, i) => i); return m.tide ? [wave % all.length] : all.filter(i => wave >= (m.opens?.[i] ?? 0)); };
/** The way under water just now: not while somebody is still walking there. */
export const flooded = (g: Battle, way: number) => !!g.map.tide && !waysAt(g.map, g.foes.length || g.queue.length ? g.wave - 1 : g.wave).includes(way) && !g.foes.some(e => e.way === way);
/** The wind blows to the right for 4 of every 11 seconds, and only while there is somebody to blow at. */
export const gust = (g: Battle) => !!g.map.wind && g.t % 11 > 7;
/** Where the lighthouse points, in radians, and half the width of its beam. */
export const beamAt = (g: Battle) => (g.t * 0.6) % (Math.PI * 2), BEAM = 0.3;
const lit = (g: Battle, e: { x: number; y: number }) => { const b = g.map.beam!, dx = e.x - b.x, dy = e.y - b.y, a = Math.atan2(dy, dx) - beamAt(g); return Math.hypot(dx, dy) < b.r && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < BEAM; };
export const totalWaves = (g: Battle) => (g.endless ? Infinity : g.map.waves.length);

// ---- Shopping ----
export const price = (g: Battle, cls: HeroId) => Math.round(HEROES[cls].cost * (1 + CROWD * g.heroes.filter(h => h.cls === cls).length) / 5) * 5;
export const upgradePrice = (h: HeroUnit) => (h.level > 3 ? 0 : Math.round(HEROES[h.cls].cost * UP[h.level - 1] / 5) * 5);
/** Full price back until the next wave starts, then 80%. */
export const refund = (g: Battle, h: HeroUnit) => (h.bought === g.wave && !g.foes.length && !g.queue.length ? h.spent : Math.floor(h.spent * 0.8));
export const heroAt = (g: Battle, spot: number) => g.heroes.find(h => h.spot === spot);
/** How far from its end each path goes into the cardboard tunnel that leads into the keep. Nobody can be seen past that point. */
export const GATE = 60;
/** Enemies walk up to this far to either side of the middle of a path. */
export const LANE = 9;
/** Less path than this, about the width of the rug, is hardly worth paying for. */
export const LOW_REACH = 50;
/** Which parts of each path a hero on this cushion can hit, by the same rule as the battle: for every point, the share of enemies walking there that are close enough, 0 to 1. */
export function covered(g: Battle, cls: HeroId, spot: number, range: number): number[][] {
  const [x, y] = g.map.spots[spot], R = reach(g.map, spot, range), near = HEROES[cls].levels[0].near ?? 0, tun = g.map.tunnel, at = postOf(g, x, y);
  return g.paths.map((p, way) => p.pts.map((q, i) => {
    const s = i * STEP; if (s <= 14 || tun && s > tun[0] && s < tun[1]) return 0;
    if (cls === 'conjurer') return way === at.way && s > at.post - R * 1.5 && s < at.post + R * 0.6 ? 1 : 0; // the mice run along the path
    const a = pointAt(p, s + 6), d = Math.hypot(a.x - q.x, a.y - q.y) || 1; let n = 0;
    for (const side of [-1, -0.5, 0, 0.5, 1]) { const far = Math.hypot(q.x - (a.y - q.y) / d * side * LANE - x, q.y + (a.x - q.x) / d * side * LANE - y); if (far < R && far >= near) n++; }
    return n / 5;
  }));
}
/** A blocker walks out to the path, so only the others can be too far away. */
export const lowReach = (g: Battle, cls: HeroId, spot: number) => cls !== 'fighter' && covered(g, cls, spot, statsOf(cls, 1, -1).range).flat().reduce((a, b) => a + b, 0) * STEP < LOW_REACH;
/** Where a blocker from this cushion stands on the nearest path: never inside a tunnel. */
export function postOf(g: Battle, x: number, y: number) {
  let best = 1e9, way = 0, post = 0;
  const doors = g.map.hides === 'doors' ? g.map.tunnel : undefined; // the way between two doors is nowhere at all
  g.paths.forEach((p, i) => { const n = nearest(p, x, y, doors); if (n.d < best) { best = n.d; way = i; post = n.s; } });
  const tun = g.map.tunnel;
  if (tun && post > tun[0] - 14 && post < tun[1] + 14) post = post < (tun[0] + tun[1]) / 2 ? tun[0] - 16 : tun[1] + 16;
  return { way, post: Math.min(post, g.paths[way].len - GATE - 22) };
}
function settle(g: Battle, h: HeroUnit, spot: number) {
  const [x, y] = g.map.spots[spot]; h.spot = spot; h.x = x; h.y = y; Object.assign(h, postOf(g, x, y));
  const p = pointAt(g.paths[h.way], h.post); h.px = p.x; h.py = p.y;
}
export function place(g: Battle, spot: number, cls: HeroId): HeroUnit | null {
  const cost = price(g, cls);
  if (g.over || !g.map.spots[spot] || buried(g, spot) || heroAt(g, spot) || cost > g.coins) return null;
  g.coins -= cost;
  const h: HeroUnit = { id: g.ids++, cls, spot, level: 1, branch: -1, spent: cost, bought: g.wave, x: 0, y: 0, cd: 0.3, settle: 0.5, stun: 0, inked: 0, cold: false, way: 0, post: 0, px: 0, py: 0, stamina: HEROES[cls].levels[0].stamina ?? 0, napping: 0, aim: 0, acted: -9, lullAt: 0, tally: 0, beaten: 0 };
  settle(g, h, spot); g.heroes.push(h); g.notes.most = Math.max(g.notes.most, g.heroes.length); if (HEROES[cls].kind === 'magic') g.notes.magic = 1; return h;
}
export function upgrade(g: Battle, h: HeroUnit, branch: 0 | 1 = 0): boolean {
  const cost = upgradePrice(h);
  if (g.over || h.level > 3 || cost > g.coins) return false;
  g.coins -= cost; h.spent += cost; h.level++; if (h.level === 4) h.branch = branch;
  h.stamina = stats(h).stamina ?? 0; h.napping = 0; return true;
}
export function sell(g: Battle, h: HeroUnit) { if (g.over) return; g.coins += refund(g, h); g.heroes = g.heroes.filter(o => o !== h); g.mice = g.mice.filter(m => m.by !== h); }
/** Moving is free, but the hero needs a moment to get comfortable. */
export function move(g: Battle, h: HeroUnit, spot: number): boolean {
  if (g.over || !g.map.spots[spot] || buried(g, spot) || heroAt(g, spot)) return false;
  settle(g, h, spot); h.settle = g.foes.length ? 3 : 0.5; return true;
}

// ---- Waves ----
export const canStart = (g: Battle) => !g.over && g.wave < totalWaves(g) && !g.queue.length;
/** Extra biscuits for not waiting: shrinks to nothing over 20 seconds after the last enemy walked in. */
export const earlyBonus = (g: Battle) => (g.wave && canStart(g) ? Math.max(0, Math.ceil((g.bonusUntil - g.t) / 20 * (12 + g.wave * 3))) : 0);
export function startWave(g: Battle): boolean {
  if (!canStart(g)) return false;
  g.coins += earlyBonus(g); if (g.foes.length) g.notes.early++;
  const ways = waysAt(g.map, g.wave), list = readWave(waveText(g.map, g.wave, g.endless, g.level), ways.length);
  g.map.opens?.forEach((n, way) => { if (n && n === g.wave) g.events.push({ k: 'gate', way }); });
  g.queue = list.map(s => ({ ...s, way: ways[s.way], at: g.t + 0.4 + s.t, wave: g.wave })); g.active.push(g.wave);
  g.events.push({ k: 'wave', n: ++g.wave }); return true;
}
/** Later waves and later maps are tougher. */
export const toughness = (m: GameMap, wave: number, level = 1) => m.hp * LEVELS[level].hp * (1 + 0.13 * wave + 0.011 * wave * wave + (wave >= m.waves.length ? (wave - m.waves.length + 1) ** 2 * 0.02 : 0));
function spawn(g: Battle, foe: FoeId, way: number, s: number, tough: number): FoeUnit {
  const f = FOES[foe], hp = Math.round(f.hp * tough), id = g.ids++;
  const e: FoeUnit = { id, foe: f, way, s, lane: f.boss ? 0 : (rand(g) - 0.5) * 2 * LANE, x: 0, y: 0, hp, max: hp, slow: 0, stun: 0, pushSafe: 0, stunSafe: 0, mark: 0, markFor: 0, held: 0, seen: !f.sneaky, ok: false, hiddenFor: 0, next: 4, dash: 0, hitAt: -9, under: false, gone: false, hat: 0, zoom: false, wild: false, tricked: false, proof: 0, roll: 0, foam: 0, tired: 0, turns: 0 };
  where(g, e); g.foes.push(e); return e;
}
const A = { x: 0, y: 0 }, B = { x: 0, y: 0 };
function where(g: Battle, e: FoeUnit) {
  const p = g.paths[e.way]; pointAt(p, e.s, A); pointAt(p, e.s + 6, B);
  const d = Math.hypot(B.x - A.x, B.y - A.y) || 1; e.x = A.x - (B.y - A.y) / d * e.lane; e.y = A.y + (B.x - A.x) / d * e.lane;
}

// ---- Hurting ----
function hurt(g: Battle, e: FoeUnit, dmg: number, kind: 'claw' | 'magic', by: HeroUnit | null, pierce = false, quiet = false) {
  if (e.gone || e.under) return;
  if (e.hat && !quiet) { // brambles creep in underneath, and claws close by knock the hat off
    const claws = by && HEROES[by.cls].kind === 'claw' && by.cls !== 'ranger' && by.cls !== 'artificer'; e.hat = claws ? 0 : e.hat - 1; e.hitAt = g.t; g.events.push({ k: 'hat', e }); if (!claws) return;
  }
  if (e.foam && !quiet) { e.foam--; e.hitAt = g.t; return; } // a bubble, and brambles creep in underneath
  if (e.wild) dmg *= 0.35; if (g.t < e.tired) dmg *= 1.8;
  let crit = false;
  if (by && !quiet && rand(g) < (g.map.kinds && spotKind(g.map, by.spot) === 'moon' ? 0.2 : 0.05)) { crit = true; dmg *= 3; } // a natural 20
  if (kind === 'claw' && !pierce) dmg = Math.max(dmg - (e.foe.armour ?? 0), dmg * 0.25);
  if (kind === 'magic') dmg *= 1 - (e.foe.ward ?? 0);
  if (kind === 'claw') dmg *= 1 - (e.foe.misty ?? 0);
  if (by && e.foe.boss) dmg *= stats(by).smite ?? 1;
  dmg *= 1 + e.mark;
  if (e.held && by && by.id !== e.held) dmg *= 1 + (e.open ?? 0); // Toby has its full attention
  if (e.foe.shell && !quiet && !pierce) dmg = Math.min(dmg, e.max * e.foe.shell);
  if (by) by.tally += Math.min(dmg, e.hp);
  e.hp -= dmg; if (!quiet) { e.hitAt = g.t; g.events.push({ k: 'hit', x: e.x, y: e.y, by: by?.cls ?? 'wizard', crit, dmg }); }
  if (e.hp > 0) {
    if (e.zoom && e.hp < e.max / 2) { e.zoom = false; e.wild = true; g.events.push({ k: 'zoom', e }); }
    const rules = LEVELS[g.level];
    if (e.foe.boss && rules.calls && !e.tricked && e.hp < e.max / 2) { // once, at half strength
      e.tricked = true; if (rules.shakes) { e.proof = g.t + 5; e.stun = 0; e.mark = 0; e.markFor = 0; }
      g.events.push({ k: 'call', e, shook: !!rules.shakes }); for (let i = 0; i < 6; i++) spawn(g, 'dust', e.way, Math.max(0, e.s - 30 + i * 10), e.max / e.foe.hp);
    }
    return;
  }
  e.gone = true; if (by) by.beaten++;
  let more = 1;
  for (const h of g.heroes) { const st = stats(h); if (st.coins && Math.hypot(h.x - e.x, h.y - e.y) < reach(g.map, h.spot, st.range) + 20) more = 1 + st.coins; }
  const coins = Math.round(e.foe.coins * more); g.coins += coins; g.events.push({ k: 'beat', e, coins });
  if (e.foe.splits) for (let i = 0; i < e.foe.splits; i++) spawn(g, e.foe.into ?? 'dust', e.way, Math.max(0, e.s - (e.foe.into ? 40 : 12) + i * (e.foe.into ? 18 : 8)), e.max / e.foe.hp);
}
const stunFor = (g: Battle, e: FoeUnit, sec: number, asleep = false) => { if (g.t < e.stunSafe || g.t < e.proof) return; if (e.foe.boss) sec *= 0.35; e.stun = Math.max(e.stun, sec); e.asleep = asleep; e.stunSafe = g.t + sec + 1.6; };
/** Zoomies that are stopped leave an enemy puffed out: slower, and easier to beat. This is what blocking and slowing are for on Tiny Tiger. */
function calm(g: Battle, e: FoeUnit) { if (!e.wild) return; e.wild = false; e.tired = g.t + TIRED; g.events.push({ k: 'tired', e }); }
export const TIRED = 8;
/** Whether a Paladin keeps this hero's head cool. */
const guarded = (g: Battle, h: HeroUnit) => g.heroes.find(p => p.cls === 'paladin' && p.settle <= 0 && Math.hypot(p.x - h.x, p.y - h.y) < reach(g.map, p.spot, stats(p).range));
/** Startled, frozen or inked, unless a Paladin is near. */
function upset(g: Battle, h: HeroUnit, sec: number, how: 'fright' | 'cold' | 'ink') {
  const p = guarded(g, h); if (p) { g.events.push({ k: 'guard', h }); return false; }
  if (how === 'ink') h.inked = sec; else { h.stun = Math.max(h.stun, sec); h.cold = how === 'cold'; } return true;
}
function pushBack(g: Battle, e: FoeUnit, by: number) {
  if (g.t < e.pushSafe || g.t < e.proof || e.under) return;
  e.s = Math.max(0, e.s - by * (e.foe.boss ? 0.2 : 1)); e.pushSafe = g.t + 1.5; e.roll = 0; calm(g, e); g.events.push({ k: 'push', x: e.x, y: e.y });
}

// ---- Heroes ----
/** Held, slowed, stopped or puffed out by somebody: a Rogue pounces on these from further away. */
const easy = (g: Battle, e: FoeUnit) => !!e.held || e.stun > 0 || e.slow > 0 || g.t < e.tired;
const POUNCE = 1.6, LEAP = 0.7, BOUNCE = 1.2;
const beside = (g: Battle, h: HeroUnit, who: HeroId[], r: number) => g.heroes.some(f => who.includes(f.cls) && f.napping <= 0 && f.settle <= 0 && Math.hypot(f.px - h.x, f.py - h.y) < r);
/** With a Druid or Monk close by, a Rogue also leaps at flyers, with less force. */
const helped = (g: Battle, h: HeroUnit) => beside(g, h, ['druid', 'monk'], 120);
/** A Barbarian bounces off the shield of a Fighter who stands right by him and is awake, and spins wider. */
const bouncing = (g: Battle, h: HeroUnit) => beside(g, h, ['fighter'], 70);
function heroStep(g: Battle, h: HeroUnit) {
  const st = stats(h), info = HEROES[h.cls];
  h.settle = Math.max(0, h.settle - DT);
  if (h.stun > 0) { h.stun -= DT; return; }
  if (h.settle > 0) return;
  let haste = spotKind(g.map, h.spot) === 'sun' ? 1.25 : 1, might = spotKind(g.map, h.spot) === 'catnip' ? 1.35 : 1, bardHaste = 0, bardMight = 0;
  for (const b of g.heroes) if (b !== h && b.cls === 'bard' && b.stun <= 0 && !b.settle) {
    const bs = stats(b); if (Math.hypot(b.x - h.x, b.y - h.y) > reach(g.map, b.spot, bs.range)) continue;
    bardHaste = Math.max(bardHaste, bs.haste ?? 0); bardMight = Math.max(bardMight, bs.might ?? 0);
  }
  if (h.inked > 0) { h.inked -= DT; haste *= 0.5; }
  haste *= 1 + bardHaste; might *= 1 + bardMight;
  const R = reach(g.map, h.spot, st.range);

  if (h.cls === 'fighter') {
    if (h.napping > 0) { h.napping -= DT; if (h.napping <= 0) { h.stamina = st.stamina!; g.events.push({ k: 'wake', h }); } return; }
    const mine = g.foes.filter(e => e.held === h.id && !e.gone);
    for (const e of g.foes) {
      if (mine.length >= st.hold!) break;
      if (e.held || e.gone || e.way !== h.way && Math.hypot(e.x - h.px, e.y - h.py) > 26 || e.foe.fly || e.foe.slippery || e.under) continue;
      const near = e.way === h.way ? e.s > h.post - 20 && e.s < h.post + 8 : true;
      if (near) { e.held = h.id; e.open = st.open; e.seen = true; mine.push(e); if (mine.length === 6) g.events.push({ k: 'full', h }); }
    }
    if (!mine.length) h.stamina = Math.min(st.stamina!, h.stamina + st.stamina! * 0.07 * DT);
    for (const e of mine) if (e.stun <= 0) h.stamina -= e.foe.bite * (1 + Math.min(g.map.region, 2) * 0.45 + 0.04 * g.wave) * DT;
    if (h.stamina <= 0) { h.napping = 7; g.foes.forEach(e => { if (e.held === h.id) e.held = 0; }); g.events.push({ k: 'nap', h }); return; }
    h.cd -= DT * haste;
    if (h.cd <= 0 && mine.length) { const e = mine[0]; h.cd = st.rate; act(g, h, e.x, e.y); for (const o of h.level > 1 ? mine : [e]) hurt(g, o, st.dmg * might, 'claw', h); } // from level 2, one swing for everyone he holds
    return;
  }
  if (h.cls === 'cleric' && st.heal) for (const f of g.heroes) if (f.cls === 'fighter' && f.napping <= 0 && Math.min(Math.hypot(f.px - h.x, f.py - h.y), Math.hypot(f.x - h.x, f.y - h.y)) < R + 10) f.stamina = Math.min(stats(f).stamina!, f.stamina + st.heal * DT);
  if (h.cls === 'bard' && st.lull) {
    h.lullAt -= DT;
    if (h.lullAt <= 0 && g.foes.some(e => e.ok && Math.hypot(e.x - h.x, e.y - h.y) < R)) {
      h.lullAt = 6; g.events.push({ k: 'lull', h, r: R });
      for (const e of g.foes) if (e.ok && Math.hypot(e.x - h.x, e.y - h.y) < R) { stunFor(g, e, st.lull, true); }
    }
  }
  const pal = h.cls === 'rogue' && helped(g, h);
  const bounce = h.cls === 'barbarian' && bouncing(g, h), far = bounce ? R * BOUNCE : R;
  if (h.cls === 'barbarian') { let n = 0; for (const e of g.foes) if (e.ok && !e.foe.fly && Math.hypot(e.x - h.x, e.y - h.y) < far) n++; haste *= 1 + Math.min(0.6, Math.max(0, n - 1) * 0.12); }
  h.cd -= DT * haste;
  if (h.cd > 0) return;
  if (h.cls === 'conjurer') {
    if (!g.foes.length) return;
    h.cd = st.rate; act(g, h, h.px, h.py);
    for (let i = 0; i < st.mice!; i++) g.mice.push({ id: g.ids++, by: h, way: h.way, s: h.post + R * 0.6 - i * 15, end: h.post - R * 1.5, power: st.mouse! * might, max: st.mouse!, bump: st.bump ?? 0, x: h.px, y: h.py, hits: new Set() });
    return;
  }
  const near = g.foes.filter(e => { const caught = h.cls === 'rogue' && easy(g, e); if (!e.ok || e.foe.fly && !info.air && !pal) return false; const d = Math.hypot(e.x - h.x, e.y - h.y); return d < (caught ? R * POUNCE : far) && d >= (st.near ?? 0); });
  if (!near.length) return;
  const left = (e: FoeUnit) => g.paths[e.way].len - e.s; // how far it still has to go
  near.sort((a, b) => left(a) - left(b));
  if (h.cls === 'ranger') near.sort((a, b) => Number(!!b.foe.fly) - Number(!!a.foe.fly));
  if (st.strongest) near.sort((a, b) => b.hp - a.hp);
  if (h.cls === 'cleric') near.sort((a, b) => (a.markFor > 1 ? 1 : 0) - (b.markFor > 1 ? 1 : 0));
  if (h.cls === 'monk') near.sort((a, b) => Number(a.pushSafe > g.t) - Number(b.pushSafe > g.t));
  if (h.cls === 'paladin') near.sort((a, b) => Number(!!b.foe.boss) - Number(!!a.foe.boss) || b.hp - a.hp);
  if (h.cls === 'artificer') { const crowd = new Map(near.map(e => [e, near.filter(o => Math.hypot(o.x - e.x, o.y - e.y) < st.splash!).length])); near.sort((a, b) => crowd.get(b)! - crowd.get(a)! || left(a) - left(b)); }
  const e = near[0]; h.cd = st.rate; act(g, h, e.x, e.y);
  const dmg = st.dmg * might;
  switch (h.cls) {
    case 'barbarian': g.events.push({ k: 'spin', h, r: far }); for (const o of near) { hurt(g, o, dmg, 'claw', h); if (st.stun) stunFor(g, o, st.stun); } break;
    case 'rogue': { const caught = easy(g, e); hurt(g, e, dmg * (caught ? st.backstab! : 1) * (e.foe.fly ? LEAP : 1), 'claw', h, true); break; }
    case 'paladin': hurt(g, e, dmg, 'claw', h); break;
    case 'monk':
      for (const o of st.splash ? near.filter(o => Math.hypot(o.x - e.x, o.y - e.y) < st.splash!) : [e]) { hurt(g, o, dmg, 'claw', h); if (!o.gone) pushBack(g, o, st.push!); } break;
    case 'druid': {
      const p = pointAt(g.paths[e.way], e.s + (e.held ? 0 : 14));
      g.patches.push({ x: p.x, y: p.y, r: st.splash!, left: 3.2, slow: st.slow!, dps: dmg, root: st.root ?? 0, caught: new Set(), by: h, ivy: h.branch === 1 }); break;
    }
    case 'wizard': if (st.chain) {
      const pts = [{ x: h.x, y: h.y - 30 }], hit = new Set<number>(); let at: FoeUnit | undefined = e, power = dmg;
      while (at && hit.size < st.chain) {
        hit.add(at.id); pts.push({ x: at.x, y: at.y - (at.foe.fly ? 36 : 10) }); hurt(g, at, power, 'magic', h); power *= 0.88; const from: FoeUnit = at;
        at = g.foes.filter(o => o.ok && !o.gone && !hit.has(o.id) && Math.hypot(o.x - from.x, o.y - from.y) < 75).sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y))[0];
      }
      g.events.push({ k: 'zap', pts }); break;
    } // otherwise it throws yarn, below
    // falls through
    default:
      for (const o of near.slice(0, st.shots ?? 1)) g.shots.push({ id: g.ids++, kind: h.cls, from: h, x: h.x, y: h.y - 26, tx: o.x, ty: o.y - 8, target: o.id, speed: h.cls === 'ranger' ? 420 : h.cls === 'artificer' ? 210 : 250, dmg });
  }
}
function act(g: Battle, h: HeroUnit, x: number, y: number) { h.acted = g.t; h.aim = Math.atan2(y - h.y, x - h.x); g.events.push({ k: 'attack', h }); }

function shotStep(g: Battle, s: Shot): boolean {
  const e = g.foes.find(f => f.id === s.target && !f.gone); if (e) { s.tx = e.x; s.ty = e.y - (e.foe.fly ? 26 : 8); }
  const d = Math.hypot(s.tx - s.x, s.ty - s.y), go = s.speed * DT;
  if (d > go) { s.x += (s.tx - s.x) / d * go; s.y += (s.ty - s.y) / d * go; return true; }
  const st = stats(s.from), info = HEROES[s.from.cls];
  if (st.splash) {
    g.events.push({ k: 'burst', x: s.tx, y: s.ty, r: st.splash, by: s.from.cls });
    for (const o of [...g.foes]) if (Math.hypot(o.x - s.tx, o.y - 8 - s.ty) < st.splash + 4) hurt(g, o, s.dmg, info.kind, s.from);
  } else if (e) {
    if (st.mark && g.t >= e.proof) { e.mark = Math.max(e.mark, st.mark); e.markFor = 4; }
    hurt(g, e, s.dmg, info.kind, s.from); if (s.from.cls === 'bard' && !e.gone) calm(g, e); // a lullaby for zoomies
  }
  return false;
}

export function cast(g: Battle, spell: SpellId, x = 0, y = 0): boolean {
  if (g.over || g.spells[spell] > 0) return false;
  g.spells[spell] = SPELLS[spell].wait; g.notes.casts++; let n = 0;
  if (spell === 'storm') {
    g.events.push({ k: 'burst', x, y, r: 64, by: 'storm' });
    const power = 45 * toughness(g.map, Math.max(0, g.wave - 1), g.level);
    for (const e of [...g.foes]) if (Math.hypot(e.x - x, e.y - y) < 68) { n++; hurt(g, e, power, 'magic', null, false); if (!e.gone) stunFor(g, e, 0.8); }
  } else { g.events.push({ k: 'yawn' }); for (const e of g.foes) if (g.t >= e.proof) { n++; e.stun = Math.max(e.stun, e.foe.boss ? 1.5 : 3); e.asleep = true; } }
  g.events.push({ k: 'cast', spell, n });
  return true;
}

export function step(g: Battle) {
  if (g.over) return;
  g.t += DT;
  for (const k of ['storm', 'yawn'] as const) if (g.foes.length || g.queue.length) g.spells[k] = Math.max(0, g.spells[k] - DT);
  while (g.queue.length && g.queue[0].at <= g.t) {
    const s = g.queue.shift()!, e = spawn(g, s.foe, s.way, 0, toughness(g.map, s.wave, g.level)), rules = LEVELS[g.level];
    if (!e.foe.boss && s.foe !== 'dust' && ++g.sent % 2 === 0) { if (rules.hats && !e.foe.fly) e.hat = HAT; if (rules.zoomies) e.zoom = true; }
    if (!g.queue.length) g.bonusUntil = g.t + 20;
  }
  const spr = g.map.sprinkler, wet = !!spr && g.t % 9 < 4.5, rangers = g.heroes.filter(h => HEROES[h.cls].sees && h.settle <= 0), shining = g.heroes.filter(h => h.cls === 'paladin' && stats(h).slow && h.settle <= 0 && h.stun <= 0), windy = gust(g);
  g.patches = g.patches.filter(p => (p.left -= DT) > 0);

  for (const e of g.foes) { // who can be seen, and how fast it goes
    e.slow = 0; const tun = g.map.tunnel; e.under = !!tun && e.s > tun[0] && e.s < tun[1];
    if (e.markFor > 0 && (e.markFor -= DT) <= 0) e.mark = 0;
    if (!e.foe.fly && !e.under) {
      for (const p of g.patches) if (Math.hypot(e.x - p.x, e.y - p.y) < p.r) {
        e.slow = Math.max(e.slow, p.slow); hurt(g, e, p.dps * DT, 'magic', p.by, false, true);
        if (p.root && !p.caught.has(e.id)) { p.caught.add(e.id); stunFor(g, e, p.root); }
      }
      if (wet && Math.hypot(e.x - spr!.x, e.y - spr!.y) < spr!.r) e.slow = Math.max(e.slow, 0.45);
      for (const z of g.map.zones ?? []) if (z.kind === 'sleepy' && Math.hypot(e.x - z.x, e.y - z.y) < z.r) e.slow = Math.max(e.slow, 0.4);
      for (const h of shining) if (Math.hypot(e.x - h.x, e.y - h.y) < reach(g.map, h.spot, stats(h).range)) e.slow = Math.max(e.slow, stats(h).slow!);
    }
    if (e.gone) continue;
    if (g.t < e.proof || e.foe.steady) e.slow = 0;
    const shone = !!g.map.beam && !e.under && lit(g, e); if (shone && g.t >= e.proof) { e.mark = Math.max(e.mark, 0.35); e.markFor = Math.max(e.markFor, 0.2); }
    const spotted = rangers.some(h => Math.hypot(h.x - e.x, h.y - e.y) < reach(g.map, h.spot, stats(h).range)) || !e.seen && e.foe.sneaky && g.heroes.some(h => Math.hypot(h.x - e.x, h.y - e.y) < NOSE) || shone || e.seen && e.foe.sneaky && g.heroes.some(h => Math.hypot(h.x - e.x, h.y - e.y) < NOSE + 12);
    if (e.foe.sneaky) e.seen = spotted || !!e.held;
    if (e.hiddenFor > 0) { e.hiddenFor -= DT; e.seen = spotted || !!e.held || e.hiddenFor <= 0; }
    e.ok = e.seen && !e.under && e.s > 14;
    if (e.held) { const h = g.heroes.find(o => o.id === e.held); if (!h || h.napping > 0 || h.settle > 0 || e.way === h.way && Math.abs(e.s - h.post) > 34) e.held = 0; }
    let v = e.foe.speed * (1 - e.slow * (e.foe.boss ? 0.5 : 1));
    if (e.wild) { if (e.held || e.stun > 0 || e.slow > 0) calm(g, e); else v *= 1.9; }
    if (g.t < e.tired) v *= 0.65;
    if (e.foe.rolls) { e.roll = e.held || e.stun > 0 ? 0 : Math.min(1.3, e.roll + 0.075 * DT); v *= 1 + e.roll; }
    if (!e.foe.fly) for (const z of g.map.zones ?? []) if (z.kind === 'ice' && Math.hypot(e.x - z.x, e.y - z.y) < z.r) { v *= 1.6; break; }
    if (windy && !e.under) { pointAt(g.paths[e.way], e.s, A); pointAt(g.paths[e.way], e.s + 6, B); v *= 1 + (e.foe.fly ? 0.8 : 0.5) * (e.foe.boss ? 0.5 : 1) * (B.x - A.x) / 6; }
    if (e.under && g.map.hides === 'doors') v = 420;
    if (e.dash > 0) { e.dash -= DT; v *= 2.1; }
    if (e.stun > 0) { e.stun -= DT; v = 0; }
    if (e.held) v = 0;
    if (e.foe.heals && e.stun <= 0) for (const o of g.foes) if (o !== e && !o.gone && o.hp < o.max && Math.hypot(o.x - e.x, o.y - e.y) < 58) o.hp = Math.min(o.max, o.hp + e.foe.heals * (e.max / e.foe.hp) * DT * (o.foe.boss ? 2 : 1));
    if (e.foe.squawks && e.ok && e.stun <= 0) for (const h of g.heroes) if (!e.scared?.has(h.id) && Math.hypot(h.x - e.x, h.y - e.y) < 46) { (e.scared ??= new Set()).add(h.id); if (upset(g, h, 1.4, 'fright')) g.events.push({ k: 'squawk', e }); }
    if (e.foe.rings && e.stun <= 0 && e.s > 14 && !e.under && (e.next -= DT) <= 0) {
      e.next = 6; g.events.push({ k: 'ring', e });
      for (const o of g.foes) if (o !== e && !o.foe.boss && !o.gone && Math.hypot(o.x - e.x, o.y - e.y) < 85) { o.stun = 0; o.dash = 1.4; }
    }
    if (e.foe.boss && e.stun <= 0 && !e.under && (e.next -= DT) <= 0) {
      if (e.foe.id === 'winston') { e.next = 7; g.events.push({ k: 'bark', e }); for (const h of g.heroes) if (Math.hypot(h.x - e.x, h.y - e.y) < 100) upset(g, h, 2, 'fright'); }
      if (e.foe.id === 'buster') { e.next = 8; e.dash = 1.8; e.hp = Math.min(e.max, e.hp + e.max * 0.04); g.events.push({ k: 'snack', e }); }
      if (e.foe.id === 'umbreon') { e.next = 8; e.hiddenFor = 3.2; e.seen = false; g.events.push({ k: 'cloak', e }); }
      const close = (r: number, n: number) => g.heroes.map(h => ({ h, d: Math.hypot(h.x - e.x, h.y - e.y) })).filter(o => o.d < r).sort((a, b) => a.d - b.d).slice(0, n).map(o => o.h), spots = (l: HeroUnit[]) => l.map(h => ({ x: h.x, y: h.y }));
      if (e.foe.id === 'flurry') { e.next = 7; const l = close(150, 3); if (l.length) g.events.push({ k: 'cold', e, at: spots(l) }); for (const h of l) upset(g, h, 2.6, 'cold'); }
      if (e.foe.id === 'olive') { e.next = 8; const l = close(155, 4); if (l.length) g.events.push({ k: 'ink', e, at: spots(l) }); for (const h of l) upset(g, h, 5, 'ink'); }
      if (e.foe.id === 'bath') { // a splash, then bubbles, then a splash
        e.next = 5; if (e.turns++ % 2) { const l = close(130, 4); if (l.length) g.events.push({ k: 'splash', e, at: spots(l) }); for (const h of l) upset(g, h, 2, 'fright'); }
        else { g.events.push({ k: 'foam', e }); for (const o of g.foes) if (Math.hypot(o.x - e.x, o.y - e.y) < 130) o.foam = o === e ? 4 : 2; }
      }
    }
    e.s += v * DT; where(g, e);
    if (e.s >= g.paths[e.way].len - 14) {
      e.gone = true; const lost = Math.min(g.lives, e.foe.boss ? 4 : 1); g.lives -= lost; g.events.push({ k: 'leak', e, lives: lost });
      if (g.lives <= 0) { g.over = 'lost'; g.events.push({ k: 'lost' }); g.foes = g.foes.filter(f => !f.gone); return; }
    }
  }
  for (const h of g.heroes) heroStep(g, h);
  g.shots = g.shots.filter(s => shotStep(g, s));
  g.mice = g.mice.filter(m => {
    m.s -= 88 * DT; if (m.s < m.end || m.s < 0) return false;
    const p = pointAt(g.paths[m.way], Math.min(m.s, g.paths[m.way].len)); m.x = p.x; m.y = p.y;
    for (const e of g.foes) if (!e.gone && !e.under && !e.foe.fly && !m.hits.has(e.id) && Math.hypot(e.x - m.x, e.y - m.y) < 20) {
      m.hits.add(e.id); e.seen = true; const use = Math.min(m.power, Math.max(12, e.hp * 1.6)); m.power -= use;
      hurt(g, e, use, 'magic', m.by); if (m.bump && !e.gone) stunFor(g, e, m.bump);
      if (m.power <= 1) return false;
    }
    return true;
  });
  g.foes = g.foes.filter(e => !e.gone);
  if (g.active.length && !g.foes.length && !g.queue.length) { // the path is clear
    let coins = 0;
    for (const n of g.active) {
      coins += 40 + n * 9; g.cleared++;
      if (g.cleared % 2 === 0 && g.lives < LEVELS[g.level].lives) { const h = g.heroes.find(o => stats(o).lives); if (h) { g.lives++; g.events.push({ k: 'life', h }); } }
    }
    for (const h of g.heroes) { const n = stats(h).bake; if (n) { coins += n; g.events.push({ k: 'bake', h, coins: n }); } }
    g.coins += coins; g.active = []; g.shots = []; g.mice = []; g.events.push({ k: 'clear', n: g.wave, coins });
    for (const h of g.heroes) { h.stun = h.inked = 0; h.napping = 0; h.stamina = stats(h).stamina ?? 0; }
    if (g.wave >= totalWaves(g)) { g.over = 'won'; g.events.push({ k: 'won' }); }
  }
}

// ---- Keeping a battle for later (only between waves) ----
export type Saved = { map: number; level?: number; seed: number; endless: boolean; coins: number; lives: number; wave: number; heroes: [HeroId, number, number, number, number][]; dug?: number[]; notes?: Notes };
export const pack = (g: Battle): Saved => ({ map: g.map.id, level: g.level, seed: g.seed, endless: g.endless, coins: g.coins, lives: g.lives, wave: g.wave, heroes: g.heroes.map(h => [h.cls, h.spot, h.level, h.branch, h.spent]), ...(g.dug.length ? { dug: [...g.dug] } : {}), notes: { ...g.notes } });
/** Null if the saved battle makes no sense. */
export function unpack(s: unknown): Battle | null {
  const v = s as Saved, whole = (n: unknown, lo: number, hi: number) => Number.isInteger(n) && (n as number) >= lo && (n as number) <= hi;
  if (!v || typeof v !== 'object' || !whole(v.map, 1, MAPS.length) || !whole(v.level ?? 1, 0, LEVELS.length - 1) || !whole(v.lives, 1, LEVELS[v.level ?? 1].lives) || !whole(v.coins, 0, 1e7) || !whole(v.seed, 1, 2147483646) || !Array.isArray(v.heroes)) return null;
  const g = newBattle(v.map, v.seed, v.endless === true, v.level ?? 1);
  if (!whole(v.wave, 0, g.endless ? 9999 : g.map.waves.length - 1)) return null;
  if (v.dug !== undefined && (!Array.isArray(v.dug) || new Set(v.dug).size !== v.dug.length || !v.dug.every(i => g.map.buried?.includes(i)))) return null;
  g.dug = [...v.dug ?? []];
  for (const row of v.heroes) {
    if (!Array.isArray(row)) return null;
    const [cls, spot, level, branch, spent] = row;
    if (!Object.hasOwn(HEROES, cls) || !whole(spot, 0, g.map.spots.length - 1) || heroAt(g, spot) || buried(g, spot) || !whole(level, 1, 4) || !whole(branch, level === 4 ? 0 : -1, level === 4 ? 1 : -1) || !whole(spent, 0, 1e6)) return null;
    g.coins = 1e9; const h = place(g, spot, cls)!; h.level = level; h.branch = branch as -1 | 0 | 1; h.spent = spent; h.bought = -1; h.stamina = stats(h).stamina ?? 0;
  }
  g.coins = v.coins; g.lives = v.lives; g.wave = v.wave; g.cleared = v.wave;
  const n = v.notes, had = ['most', 'magic', 'casts', 'early'] as const; // a battle from before these were kept: nobody knows, so it cannot count
  g.notes = n && typeof n === 'object' && had.every(k => whole(n[k], 0, 1e6)) ? { most: n.most, magic: n.magic, casts: n.casts, early: n.early } : { most: 99, magic: 1, casts: 99, early: 0 }; return g;
}
