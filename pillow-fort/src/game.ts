// The rules, without a screen. A shot is a pull (whole half units) and the step of the tap, so the same shot always gives the same result.
import { World, cos, reachX, reachY, reshape, turn, weigh } from './physics.ts';
import type { Body } from './physics.ts';
import { ARMOR, CATS, HEAVY, LEVELS, MATTER, PIECES, TOUGH, isDog, strength } from './levels.ts';
import type { Armor, CatId, DogId, Kind, Level, Matter, Round, Wind } from './levels.ts';
export { starsFor } from './levels.ts';
export const WIDTH = 690, START = { x: 104, y: -104 }, PULL = 74, LEAST = 14, CAT_R = 19, SPEED = 10.4, LAST = 960;
/** Points. One dog is worth more than breaking everything in any level, so a win always beats a loss (a test guards that). */
export const DOG = 1000, CAT = 250;
export type Dog = { who: DogId; body: Body; homeX: number; homeY: number; happy: boolean; roof: { b: Body; x: number; y: number }[]; armor: Armor | null; /** What the armour can still take, and the steps for which a dog looks after what it lost. */ hp: number; stunned: number };
export type Event = { type: 'launch' | 'trick' | 'bump' | 'happy' | 'next' | 'won' | 'out' | 'hurt' | 'break' | 'fade' | 'dent' | 'clatter' | 'no'; x: number; y: number; power: number; who?: DogId; cat?: CatId; how?: 'lap' | 'fort'; kind?: string; id?: number; a?: number; points?: number; armor?: Armor; matter?: Matter };
export type Flight = { cat: CatId; body: Body; age: number; touched: boolean; used: number; still: number; left: boolean; /** Has met something too tough. */ no: boolean; /** Has bounced off a bed. Only the achievements ask. */ bounced?: boolean };
export type Game = { no: number; level: Level; world: World; cats: CatId[]; dogs: Dog[]; phase: 'aim' | 'fly' | 'won' | 'out'; fly: Flight | null; events: Event[]; /** Shots in this level that sent nobody home, carried over a retry. */ misses: number; happyBefore: number; tick: number; /** Everything the fort is made of, and where it stood. */ parts: { b: Body; x: number; y: number }[]; broken: number; brokenPoints: number; shots: number; /** Steps the vacuum has driven, and who started on it. It stands still while the player reads. */ clock: number; riders: Body[] };

export function newGame(no: number, misses = 0, level: Level = LEVELS[no - 1]): Game {
  const world = new World(), dogs: Dog[] = [];
  world.add('floor', WIDTH / 2, 200, { w: 4000, h: 400, mu: 1.3 }); world.add('wall', -200, -1000, { w: 400, h: 4000, mu: 0.3 }); world.add('wall', WIDTH + 200, -1000, { w: 400, h: 4000, mu: 0.3 });
  world.add('ceiling', WIDTH / 2, -1500, { w: 4000, h: 400 });
  const put: Body[] = [];
  for (const [kind, x, height] of level.put) {
    const p = PIECES[kind], half = p.r ?? p.w! / 2, tall = p.r ?? p.h! / 2;
    let top = 0; for (const b of put) if (Math.abs(b.x - x) < half + reachX(b) - 0.01) top = Math.min(top, b.y - reachY(b));
    if (height !== undefined) top = -height;
    put.push(world.add(kind, x, top - tall, p));
  }
  const vac = put.find(b => b.kind === 'vac'); if (vac) { world.driver = vac; world.to = vac.x; }
  for (let i = 0; i < 240; i++) world.step(); // the fort settles before anyone sees it
  for (const b of put) if (isDog(b.kind)) dogs.push({ who: b.kind, body: b, homeX: b.x, homeY: b.y, happy: false, roof: [], armor: null, hp: 0, stunned: 0 });
  for (const d of dogs) d.roof = put.filter(b => b.im && !isDog(b.kind) && b.y < d.homeY - 14 && b.y > d.homeY - 75 && Math.abs(b.x - d.homeX) < 62).map(b => ({ b, x: b.x, y: b.y }));
  dogs.forEach((d, i) => { const a = level.wear?.[i]; if (a) { d.armor = a; d.hp = ARMOR[a].hp; weigh(d.body, PIECES[d.who].density * 6); } }); // sits firmly while it is dressed up
  const parts = put.filter(b => !isDog(b.kind)).map(b => ({ b, x: b.x, y: b.y })); for (const { b } of parts) b.hp = b.full = TOUGH[b.kind as keyof typeof TOUGH].hp;
  return { no, level, world, cats: [...level.cats], dogs, phase: 'aim', fly: null, events: [], misses, happyBefore: 0, tick: 0, parts, broken: 0, brokenPoints: 0, shots: 0, clock: 0, riders: vac ? put.filter(b => b.rides) : [] };
}
const tell = (g: Game, type: Event['type'], b: { x: number; y: number }, power = 0, more: Partial<Event> = {}) => { g.events.push({ type, x: b.x, y: b.y, power, ...more }); };

/** The pull the finger means: whole half units, at most PULL long, never into the floor. Null when it is back at the start, which cancels. */
export function pullOf(dx: number, dy: number): { x: number; y: number } | null {
  let d = Math.sqrt(dx * dx + dy * dy); if (d < LEAST) return null;
  if (d > PULL) { dx *= PULL / d; dy *= PULL / d; d = PULL; }
  return { x: Math.round(dx * 2) / 2, y: Math.round(dy * 2) / 2 };
}
/** The air moves up to 430 above the floor. */
const windy = (w: Wind | undefined, x: number, y: number) => !!w && x > w[0] && x < w[1] && y > -430;
/** The first part of the flight, for the dotted line. Same sums as the real one. */
export function path(p: { x: number; y: number }, steps = 60, every = 6, wind?: Wind) {
  const out: { x: number; y: number }[] = []; let x = START.x + p.x, y = START.y + p.y, vy = -p.y * SPEED, vx = -p.x * SPEED;
  for (let i = 1; i <= steps; i++) { if (windy(wind, x, y)) { vx += wind![2] / 120; vy += wind![3] / 120; } vy += 700 / 120; x += vx / 120; y += vy / 120; if (i % every === 0) out.push({ x, y }); }
  return out;
}
export function launch(g: Game, p: { x: number; y: number }): boolean {
  if (g.phase !== 'aim' || !g.cats.length) return false;
  const cat = g.cats.shift()!, body = g.world.add('cat', START.x + p.x, START.y + p.y, { r: CAT_R, density: 1, mu: 0.6, e: 0.25 });
  body.vx = -p.x * SPEED; body.vy = -p.y * SPEED;
  g.fly = { cat, body, age: 0, touched: false, used: -1, still: 0, left: false, no: false }; g.happyBefore = g.dogs.filter(d => d.happy).length; g.phase = 'fly'; g.shots++; tell(g, 'launch', body, 1, { cat }); return true;
}
export const canTrick = (g: Game) => { const f = g.fly; return !!f && !f.left && f.used < 0 && f.age > 5 && (!f.touched || f.cat === 'cassian'); };
/** One tap in the air. */
export function trick(g: Game): boolean {
  if (!canTrick(g)) return false;
  const f = g.fly!, b = f.body; f.used = f.age; tell(g, 'trick', b, 1, { cat: f.cat });
  if (f.cat === 'toby') { g.world.drop(b); b.r = 0; b.hw = 16; b.hh = 12; b.a = 0; b.w = 0; weigh(b, 2937 / (4 * 16 * 12)); turn(b); b.vx *= 0.22; b.vy = 640; b.e = 0; b.kind = 'flop'; }
  else if (f.cat === 'chego') { const v = Math.sqrt(b.vx * b.vx + b.vy * b.vy) || 1, k = 1080 / v; b.vx *= k; b.vy *= k; b.grav = 0.25; }
  else if (f.cat === 'midna') { b.vx = -b.vx * 0.9; b.vy = Math.min(b.vy, 0) * 0.5 - 60; weigh(b, 1.5); }
  else {
    b.grav = 0.45; b.vx *= 0.5; b.vy *= 0.5; g.world.wake();
    for (const o of g.world.bodies) { if (!o.im || o === b) continue; const dx = o.x - b.x, dy = o.y - b.y, d = Math.sqrt(dx * dx + dy * dy) || 1; if (d < 125) { const v = 300 * (1 - d / 160) * Math.min(1, 2400 / o.m); o.vx += dx / d * v; o.vy += dy / d * v; } }
  }
  return true;
}
/** Hard knocks wear things down, and what is worn out goes. Animals never take damage. */
function wear(g: Game, cat: Body | null, vx: number, vy: number) {
  const f = g.fly, who = f?.cat, no = (b: Body, m: Matter) => { if (f && !f.no) { f.no = true; tell(g, 'no', b, 1, { matter: m, id: b.id, cat: f.cat }); } };
  for (const d of g.dogs) {
    if (d.stunned) d.stunned--; if (d.happy || !d.armor) continue; const b = d.body, t = ARMOR[d.armor], own = !!cat && b.from === cat && !!who, k = own ? strength(who!, t.matter, true) : 0.7;
    if (b.blow > t.least) { const was = d.hp; d.hp -= Math.floor((b.blow - t.least) * k); if (d.hp > 0) { if (d.hp < t.hp * 0.6 && was >= t.hp * 0.6) tell(g, 'dent', b, 0, { who: d.who, armor: d.armor }); if (own && k < 1) no(b, t.matter); } }
    if (d.hp > 0 && b.a < 0.7 && b.a > -0.7) continue;
    g.broken++; g.brokenPoints += t.points; tell(g, 'clatter', b, 0, { who: d.who, armor: d.armor, points: t.points }); d.armor = null; d.hp = 0; d.stunned = 54; d.homeX = b.x; d.homeY = b.y; d.roof = []; weigh(b, PIECES[d.who].density);
  }
  for (const { b } of g.parts) {
    if (b.hp <= 0 || b.hp === Infinity) continue; const t = TOUGH[b.kind as keyof typeof TOUGH]; if (b.blow <= t.least) continue;
    const was = stage(b), m = MATTER[b.kind as keyof typeof MATTER], own = !!cat && b.from === cat && !!who, k = own ? strength(who!, m, HEAVY.includes(b.kind)) : HEAVY.includes(b.kind) ? 0.1 : 1; b.hp -= Math.floor((b.blow - t.least) * k); if (b.hp > 0) { if (own && k < 1) no(b, m); if (stage(b) !== was) tell(g, 'hurt', b, 0, { kind: b.kind }); continue; }
    g.broken++; g.brokenPoints += t.points; tell(g, 'break', b, 0, { kind: b.kind, id: b.id, a: b.a, points: t.points });
    if (own) { const keep = k > 1 ? 0.9 : 0.5; cat!.vx += (vx - cat!.vx) * keep; cat!.vy += (vy - cat!.vy) * keep; } // through it, with half of what the knock took, or most of it when it is this cat's kind of thing
    g.world.remove(b);
  }
}
/** 0 whole, 1 worn, 2 nearly gone. */
export const stage = (b: Body): 0 | 1 | 2 => b.hp >= b.full * 0.7 ? 0 : b.hp >= b.full * 0.35 ? 1 : 2;
/** Once all is still: what was knocked off its place and holds up neither a dog nor anything that still stands is cleared away. */
function tidy(g: Game) {
  const loose = new Set(g.parts.filter(p => p.b.hp > 0 && p.b.im && ((p.b.x - p.x) * (p.b.x - p.x) + (p.b.y - p.y) * (p.b.y - p.y) > 30 * 30 || p.b.a > 0.6 || p.b.a < -0.6)).map(p => p.b));
  for (let more = true; more;) { more = false; for (const c of g.world.contacts.values()) for (const [a, b] of [[c.a, c.b], [c.b, c.a]]) if (loose.has(a) && b.im && !loose.has(b)) { loose.delete(a); more = true; } }
  for (const b of loose) { b.hp = 0; tell(g, 'fade', b, 0, { kind: b.kind, id: b.id, a: b.a }); g.world.remove(b); }
}
export type Score = { dogs: number; broken: number; cats: number; total: number };
/** The three parts. Cats at home count only after a win, and called-in helpers never do. */
export function score(g: Game): Score {
  const dogs = g.dogs.filter(d => d.happy).length * DOG, cats = g.phase === 'won' ? Math.max(0, g.level.cats.length - g.shots) * CAT : 0;
  return { dogs, broken: g.brokenPoints, cats, total: dogs + g.brokenPoints + cats };
}
/** Where the vacuum is after so many steps: slow at both ends, always the same. */
export function vacAt(r: Round, clock: number) { const [from, to, all] = r; return Math.floor(((from + to) / 2 - (to - from) / 2 * cos((clock % all) / all * 6.283185307179586)) * 256 + 0.4871) / 256; }
/** One step of its round, and what counts as home for those on it goes along. */
function drive(g: Game) {
  const r = g.level.vac, v = g.world.driver; if (!r || !v) return; g.clock++; g.world.to = vacAt(r, g.clock); const dx = g.world.to - v.x;
  for (const d of g.dogs) { if (g.riders.includes(d.body)) d.homeX += dx; for (const o of d.roof) if (g.riders.includes(o.b)) o.x += dx; } for (const p of g.parts) if (g.riders.includes(p.b)) p.x += dx;
}
/** Time passes while the player waits for the right moment. Only a room with something that moves needs it. */
export function wait(g: Game, steps = 1) {
  if (!g.level.vac) return; for (let i = 0; i < steps && g.phase === 'aim'; i++) { drive(g); g.world.step(); wear(g, null, 0, 0); for (const d of g.dogs) giveUp(g, d); if (g.dogs.every(d => d.happy)) { g.phase = 'won'; tell(g, 'won', START); } }
}
/** Moved from its place, tipped over, knocked, or the fort is down: that is enough. */
function giveUp(g: Game, d: Dog) {
  if (d.happy || d.armor || d.stunned) return; const b = d.body, dx = b.x - d.homeX, dy = b.y - d.homeY;
  const down = d.roof.filter(r => { if (r.b.hp <= 0) return true; const x = r.b.x - r.x, y = r.b.y - r.y; return x * x + y * y > 28 * 28; }).length;
  if (dx * dx + dy * dy > 24 * 24 || b.a > 0.4 || b.a < -0.4 || b.knock > 190 || (d.roof.length > 0 && down * 3 >= d.roof.length * 2)) content(g, d, 'fort');
}
function content(g: Game, d: Dog, how: 'lap' | 'fort') { d.happy = true; tell(g, 'happy', d.body, 1, { who: d.who, how }); g.world.remove(d.body); }
export function step(g: Game) {
  const w = g.world, f = g.fly; g.tick++;
  if (f && !f.left && f.cat === 'cassian' && f.used >= 0 && f.body.r < 42) { const m = f.body.m; f.body.r = Math.min(42, f.body.r + 2.5); reshape(f.body, m / (3.141592653589793 * f.body.r * f.body.r)); }
  if (f && !f.left && f.body.kind === 'flop' && f.body.hw < 36) { f.body.hw += 2; reshape(f.body, 2937 / (4 * f.body.hw * f.body.hh)); }
  const cat = f && !f.left ? f.body : null, wasX = cat?.vx ?? 0, wasY = cat?.vy ?? 0;
  if (cat && !f!.touched && windy(g.level.wind, cat.x, cat.y)) { cat.vx += g.level.wind![2] / 120; cat.vy += g.level.wind![3] / 120; }
  drive(g); w.step(); wear(g, cat, wasX, wasY);
  if (f && !f.left) {
    f.age++; const b = f.body;
    for (const c of w.contacts.values()) {
      if ((c.a !== b && c.b !== b) || !c.pts.some(p => p.jn > 0 || p.sep < 0.5)) continue; const o = c.a === b ? c.b : c.a, dog = g.dogs.find(d => !d.happy && d.body === o);
      if (o.kind === 'bed') f.bounced = true;
      if (!f.touched && o.kind !== 'bed') { f.touched = true; b.grav = 1; } // a bounce is still a flight, and the trick may follow it
      if (dog && !dog.armor && !dog.stunned) { content(g, dog, 'lap'); b.vx *= 0.4; b.vy *= 0.4; }
    }
  }
  let bump = 0, at: Body | null = null; for (const b of w.bodies) if (b.im && b.knock > 60 && b.knock > bump) { bump = b.knock; at = b; } if (at) tell(g, 'bump', at, bump);
  if (g.phase !== 'fly' || !f) return;
  for (const d of g.dogs) giveUp(g, d);
  if (!f.left) { const b = f.body; f.still = b.vx * b.vx + b.vy * b.vy < 900 ? f.still + 1 : 0; if (f.still > 50 || b.asleep || f.age > 600) { f.left = true; tell(g, 'next', b, 0, { cat: f.cat }); w.remove(b); } }
  else f.age++;
  const all = g.dogs.every(d => d.happy);
  if (f.left && ((w.quiet() && g.dogs.every(d => !d.stunned)) || f.age > LAST)) {
    if (w.quiet()) tidy(g); for (const d of g.dogs) d.stunned = 0;
    const now = g.dogs.filter(d => d.happy).length; if (now === g.happyBefore) g.misses++;
    g.fly = null; g.phase = all ? 'won' : g.cats.length ? 'aim' : 'out'; if (g.phase !== 'aim') tell(g, g.phase, START);
  }
}
/** What a look at the fort tells about a dog: the thing right in front of it, else the thing over it, else what it wears. The hint box and the little signs say who is good against that. Null: the way is clear and any cat will do. */
export function barrier(g: Game, d: Dog): Matter | null {
  const x = d.body.x, y = d.body.y, all = g.parts.map(p => p.b).filter(b => b.hp > 0 && b.hp < Infinity), of = (b: Body) => MATTER[b.kind as keyof typeof MATTER];
  const front = all.filter(b => b.x < x - 15 && b.x + reachX(b) > x - 50 && b.y - reachY(b) < y + 5 && b.y + reachY(b) > y).sort((p, q) => q.x - p.x || q.y - p.y)[0]; if (front) return of(front);
  const over = all.filter(b => b.y < y - 14 && b.y > y - 75 && Math.abs(b.x - x) < reachX(b) + 5).sort((p, q) => q.y - p.y)[0]; if (over && !d.armor) return of(over);
  return d.armor ? ARMOR[d.armor].matter : over ? of(over) : null;
}
export const goodAt = (m: Matter): CatId => (Object.keys(CATS) as CatId[]).find(c => CATS[c].good === m)!;
const helper = (g: Game): CatId => { const d = g.dogs.find(d => !d.happy); return goodAt((d && barrier(g, d)) ?? 'hard'); };
/** Puts another of the waiting cats first. */
export function choose(g: Game, i: number): boolean { if (g.phase !== 'aim' || i <= 0 || i >= g.cats.length) return false; const [c] = g.cats.splice(i, 1); g.cats.unshift(c); return true; }
/** A copy to try things out on. */
export function copy(g: Game): Game { const n = structuredClone(g); Object.setPrototypeOf(n.world, World.prototype); return n; }
export const canHelp = (g: Game) => g.misses >= 3 && (g.phase === 'aim' || g.phase === 'out');
/** After three misses one more cat may come, and after three more, another. */
export function help(g: Game): boolean { if (!canHelp(g)) return false; g.misses = 0; g.cats.unshift(helper(g)); if (g.phase === 'out') g.phase = 'aim'; return true; }
/** Plays one whole shot, for the tests and the simulated player. */
export function shoot(g: Game, p: { x: number; y: number }, tap = -1, pick = 0, after = 0) { choose(g, pick); wait(g, after); if (!launch(g, p)) return; for (let i = 0; g.phase === 'fly' && i < LAST + 5; i++) { if (i === tap) trick(g); step(g); } g.events.length = 0; }
export const isPiece = (k: string): k is Kind => k in PIECES;
