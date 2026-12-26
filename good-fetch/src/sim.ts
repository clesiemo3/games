// The rules, with no drawing. `step(g)` is one 120th of a second and always does the same thing from the same start,
// so a throw is decided by its angle and the moment it leaves the paw. What happened is left in `g.events`.
export const W = 400, H = 560, DT = 1 / 120, R = 7, BULB = 8, PILLOW = 17, GLOBE = 20, MOON = 17, DOOR = 15, BELL = 13;
export const GRAVITY = 330, SPEED = 420, FROM = { x: 200, y: 74 }, STEEP = 1.42, RIM = 494, SNOW = 540, CEILING = 62; // RIM: the top of the basket. SNOW: where a ball lands
export const GARLAND = 15; // this many bulbs in one throw earn a free ball

export type CatId = 'midna' | 'toby' | 'lene' | 'chego' | 'cassian' | 'triscuit';
export type Pt = [number, number];
export type Track = { pts: Pt[]; at: number[]; length: number; speed: number };
export type Seed = { x: number; y: number; c: string; mark: boolean; order: number; fuse: number; track: number; s: number; eye?: boolean };
export type Thing =
  | { k: 'bar'; x: number; y: number; x2: number; y2: number }
  | { k: 'pillow' | 'moon'; x: number; y: number }
  | { k: 'bell'; x: number; y: number; len: number; phase: number } // x and y are the nail it hangs from
  | { k: 'ice'; x: number; y: number; len: number }
  | { k: 'globe'; x: number; y: number; from: number; to: number } // degrees, 0 is straight down
  | { k: 'wind'; x: number; y: number; w: number; h: number; push: number }
  | { k: 'warm'; x: number; y: number; h: number } // a chimney whose top is at y, with warm air for h above it
  | { k: 'door'; x: number; y: number; x2: number; y2: number };
export type Kind = Thing['k'];
export type Level = { name: string; seeds: Seed[]; things: Thing[]; tracks: Track[]; balls: number; dog: number; place: number };

/** lit: 0 dark, 1 lit during this throw and still solid, 2 part of the picture, so balls pass in front of it. */
export type Bulb = Seed & { i: number; vx: number; vy: number; lit: 0 | 1 | 2; when: number };
export type Ball = { x: number; y: number; vx: number; vy: number; r: number; kind: CatId | ''; hits: number; plough: number; batted: boolean; ax: number; ay: number; at: number; ghost: number; held: number; age: number; run: number; doors: number; wait: number };
export type State = { hit: number; used: boolean; gone: boolean; fall: number; near: number; x: number; y: number; vx: number };
export type Dog = { who: number; x: number; dir: 1 | -1; speed: number; nosed: boolean; happy: number };
export type Event = { k: 'throw' | 'lit' | 'tap' | 'wrong' | 'bar' | 'wall' | 'pillow' | 'bell' | 'ice' | 'globe' | 'shoot' | 'door' | 'split' | 'bat' | 'fetch' | 'nose' | 'land' | 'garland' | 'far' | 'won' | 'out' | 'end' | 'slip'; x: number; y: number; n: number; b?: Bulb };
export type Game = {
  level: Level; tick: number; bulbs: Bulb[]; state: State[]; flight: Ball[]; dog: Dog; balls: number; tricks: number; cat: CatId;
  chain: number; fetched: number; inRow: number; thrown: number; trick: boolean; used: number; sparks: { b: number; at: number }[]; next: number; over: '' | 'won' | 'out'; events: Event[]; quiet: boolean; nosedNow: boolean; calm: number;
};
export const DOGS = [
  { name: 'Winston', width: 82, speed: 46 }, // slow and steady, with the widest basket
  { name: 'Umbreon', width: 56, speed: 105 }, // runs for a falling ball
  { name: 'Buster', width: 62, speed: 74 }, // saves one ball in each throw with a nose
];
/** Rounded, so that every browser gets the same numbers. */
const sin = (a: number) => Math.round(Math.sin(a) * 1e6) / 1e6, cos = (a: number) => Math.round(Math.cos(a) * 1e6) / 1e6;
export function along(t: Track, s: number): Pt {
  s = ((s % t.length) + t.length) % t.length;
  let lo = 0, hi = t.at.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (t.at[m] <= s) lo = m; else hi = m; }
  const f = (s - t.at[lo]) / (t.at[hi] - t.at[lo] || 1), a = t.pts[lo], b = t.pts[hi]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}
export const swing = (t: { phase: number }, tick: number) => 0.62 * sin(tick * DT * 1.9 + t.phase);
export const globeAim = (t: { from: number; to: number }, tick: number) => (t.from + (t.to - t.from) * (0.5 + 0.5 * sin(tick * DT * 1.5))) * Math.PI / 180;
export const windOn = (tick: number) => { const s = (tick * DT) % 7; return s < 0.6 ? s / 0.6 : s < 4.4 ? 1 : s < 5 ? (5 - s) / 0.6 : 0; };

export function newGame(level: Level, cat: CatId = 'midna', extra = 0): Game {
  const g: Game = {
    level, tick: 0, flight: [], dog: { who: level.dog, x: 200, dir: 1, speed: DOGS[level.dog].speed, nosed: false, happy: 0 }, balls: level.balls + extra, tricks: 2, cat,
    bulbs: level.seeds.map((s, i) => ({ ...s, i, vx: 0, vy: 0, lit: 0, when: 0 })), state: level.things.map(t => ({ hit: -999, used: false, gone: false, fall: 0, near: 0, x: t.x, y: t.y, vx: 0 })),
    chain: 0, fetched: 0, inRow: 0, thrown: 0, trick: false, used: 0, sparks: [], next: 1, over: '', events: [], quiet: false, nosedNow: false, calm: 0,
  };
  place(g); return g;
}
export const copy = (g: Game): Game => ({ ...g, bulbs: g.bulbs.map(b => ({ ...b })), state: g.state.map(s => ({ ...s })), flight: g.flight.map(b => ({ ...b })), dog: { ...g.dog }, sparks: g.sparks.map(s => ({ ...s })), events: [] });
export const left = (g: Game) => { let n = 0; for (const b of g.bulbs) if (b.mark && !b.lit) n++; return n; };
const tell = (g: Game, k: Event['k'], x: number, y: number, n = 0, b?: Bulb) => { if (!g.quiet) g.events.push({ k, x, y, n, b }); };

/** Puts everything that moves where it is at this tick. */
function place(g: Game) {
  const t = g.tick * DT;
  for (const b of g.bulbs) if (b.track >= 0) {
    const tr = g.level.tracks[b.track], [x, y] = along(tr, b.s + tr.speed * t); if (g.tick) { b.vx = (x - b.x) / DT; b.vy = (y - b.y) / DT; } b.x = x; b.y = y;
  }
  g.level.things.forEach((th, i) => { if (th.k !== 'bell') return; const a = swing(th, g.tick), s = g.state[i], x = th.x + sin(a) * th.len; s.vx = g.tick ? (x - s.x) / DT : 0; s.x = x; s.y = th.y + cos(a) * th.len; });
}
const ball = (x: number, y: number, vx: number, vy: number, kind: CatId | '', r = R): Ball => ({ x, y, vx, vy, r, kind, hits: 0, plough: kind === 'toby' ? 7 : 0, batted: false, ax: x, ay: y, at: 0, ghost: 0, held: 0, age: 0, run: 0, doors: 0, wait: 0 });
/** angle 0 is straight down, and more is to the right. */
export function toss(g: Game, angle: number, trick = false): boolean {
  if (g.flight.length || g.over || g.balls < 1 || g.sparks.length) return false;
  const a = Math.max(-STEEP, Math.min(STEEP, angle)); trick &&= g.tricks > 0;
  g.balls--; g.thrown++; if (trick) { g.tricks--; g.used++; } g.trick = trick; g.chain = 0; g.fetched = 0; g.dog.nosed = false; g.nosedNow = false; g.calm = 0;
  for (const s of g.state) { s.used = false; s.near = 0; }
  g.flight.push(ball(FROM.x, FROM.y, sin(a) * SPEED, cos(a) * SPEED, trick ? g.cat : '', trick && g.cat === 'toby' ? 11 : R)); tell(g, 'throw', FROM.x, FROM.y); return true;
}
/** Cassian's trick: one more bat while the ball is in the air. */
export const canBat = (g: Game) => g.flight.some(b => b.kind === 'cassian' && !b.batted && b.held <= 0 && b.age > 0.15);
export function bat(g: Game): boolean {
  const b = g.flight.find(b => b.kind === 'cassian' && !b.batted && b.held <= 0 && b.age > 0.15); if (!b) return false;
  const m = nearest(g, b, 400), dx = m ? m.x - b.x : -b.vx; b.batted = true; b.vx = Math.max(-190, Math.min(190, dx * 1.5)); b.vy = m && m.y > b.y + 30 ? 120 : -390; tell(g, 'bat', b.x, b.y); return true;
}
function nearest(g: Game, b: Ball, far: number) { let best: Bulb | null = null, d = far * far; for (const o of g.bulbs) if (o.mark && !o.lit && ready(g, o)) { const q = (o.x - b.x) ** 2 + (o.y - b.y) ** 2; if (q < d) { d = q; best = o; } } return best; }
const ready = (g: Game, b: Bulb) => !b.order || b.order === g.next;

function light(g: Game, b: Bulb, by: Ball | null, spark = false): boolean {
  if (b.lit) return false;
  if (!ready(g, b)) { tell(g, 'wrong', b.x, b.y, g.next, b); return false; }
  b.lit = 1; b.when = g.tick; g.chain++; g.calm = 0; if (b.order) g.next++;
  if (by && b.mark && by.run > 300 && by.hits) tell(g, 'far', b.x, b.y, Math.round(by.run));
  tell(g, 'lit', b.x, b.y, g.chain, b);
  if (g.chain === GARLAND) { g.balls++; tell(g, 'garland', b.x, b.y); }
  if (b.fuse >= 0 && !spark) for (const o of g.bulbs) if (o.fuse === b.fuse && !o.lit) { // the three on either side catch on, one after the other
    const all = g.bulbs.filter(q => q.fuse === b.fuse), n = all.length, d = Math.abs(all.indexOf(o) - all.indexOf(b)), away = Math.min(d, n - d); if (away <= 3) g.sparks.push({ b: o.i, at: g.tick + away * 11 });
  }
  if (!g.over && left(g) === 0) { g.over = 'won'; tell(g, 'won', b.x, b.y, 0, b); }
  return true;
}
function bounce(b: Ball, nx: number, ny: number, deep: number, e: number, svx = 0, svy = 0): number {
  b.x += nx * deep; b.y += ny * deep; const vn = (b.vx - svx) * nx + (b.vy - svy) * ny; if (vn >= 0) return 0;
  if (b.kind === 'chego') { // rolls along whatever it touches
    e *= 0.3; b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; const tx = -ny, ty = nx, vt = b.vx * tx + b.vy * ty, dir = vt || (b.hits % 2 ? 1 : -1), want = Math.sign(dir) * Math.max(200, Math.abs(vt)); b.vx += (want - vt) * tx; b.vy += (want - vt) * ty; return -vn;
  }
  b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; return -vn;
}
/** Bounces off a round thing. True if it was touched. */
function round(b: Ball, x: number, y: number, r: number, e: number, svx = 0, svy = 0): number {
  const dx = b.x - x, dy = b.y - y, reach = r + b.r, d2 = dx * dx + dy * dy; if (d2 >= reach * reach) return -1;
  const d = Math.sqrt(d2), nx = d ? dx / d : 0, ny = d ? dy / d : -1; return bounce(b, nx, ny, reach - d, e, svx, svy);
}
export function nearOn(px: number, py: number, x: number, y: number, x2: number, y2: number): Pt { const dx = x2 - x, dy = y2 - y, f = Math.max(0, Math.min(1, ((px - x) * dx + (py - y) * dy) / (dx * dx + dy * dy || 1))); return [x + dx * f, y + dy * f]; }

function things(g: Game, b: Ball) {
  const list = g.level.things, late = b.age > 13;
  for (let i = 0; i < list.length; i++) {
    const t = list[i], s = g.state[i]; if (s.gone) continue;
    switch (t.k) {
      case 'bar': { const [x, y] = nearOn(b.x, b.y, t.x, t.y, t.x2, t.y2), v = round(b, x, y, 4, 0.66); if (v > 40) { b.hits++; tell(g, 'bar', b.x, b.y, v); } if (v >= 0) b.run = 0; break; }
      case 'pillow': { if (late || round(b, t.x, t.y, PILLOW, 0.6) < 0) break; const d = Math.hypot(b.x - t.x, b.y - t.y) || 1; b.vx = (b.x - t.x) / d * 400; b.vy = (b.y - t.y) / d * 400; b.hits++; s.hit = g.tick; b.run = 0; tell(g, 'pillow', t.x, t.y); break; }
      case 'bell': if (round(b, s.x, s.y, BELL, 0.7, s.vx) >= 0) {
        s.hit = g.tick; b.hits++; b.run = 0; tell(g, 'bell', s.x, s.y, s.used ? 0 : 1); if (s.used) break; s.used = true;
        g.bulbs.filter(o => !o.lit && !o.order && (o.x - s.x) ** 2 + (o.y - s.y) ** 2 < 110 * 110).sort((p, q) => (p.x - s.x) ** 2 + (p.y - s.y) ** 2 - (q.x - s.x) ** 2 - (q.y - s.y) ** 2 || p.i - q.i).slice(0, 3).forEach((o, k) => g.sparks.push({ b: o.i, at: g.tick + 12 + k * 12 }));
      } break;
      case 'ice': { const [x, y] = nearOn(b.x, b.y, t.x, t.y, t.x, t.y + t.len - 5); if (round(b, x, y, 6, 0.55) >= 0) { s.gone = true; s.hit = g.tick; s.fall = t.y; b.hits++; b.run = 0; tell(g, 'ice', t.x, t.y + t.len / 2); } break; }
      case 'globe': if (!s.used && !late && (b.x - t.x) ** 2 + (b.y - t.y) ** 2 < (GLOBE + 2) ** 2) { s.used = true; s.hit = g.tick; b.held = 0.75; b.wait = i; b.x = t.x; b.y = t.y; b.vx = b.vy = 0; b.hits++; b.run = 0; tell(g, 'globe', t.x, t.y); return; } break;
      case 'wind': if (!late && b.x > t.x && b.x < t.x + t.w && b.y > t.y && b.y < t.y + t.h) b.vx += t.push * windOn(g.tick) * DT; break;
      case 'warm':
        if (!late && Math.abs(b.x - t.x) < 22 && b.y < t.y && b.y > t.y - t.h && b.vy > -330) { b.vy -= 1150 * DT; s.hit = g.tick; }
        { const x = Math.max(t.x - 15, Math.min(t.x + 15, b.x)), y = Math.max(t.y, Math.min(t.y + 34, b.y)); if (round(b, x, y, 2, 0.5) >= 0) { b.run = 0; tell(g, 'bar', b.x, b.y, 60); } } break;
      case 'moon': { const dx = t.x - b.x, dy = t.y - b.y, d = Math.sqrt(dx * dx + dy * dy) || 1; if (d < 105 && s.near < 2.2) { s.near += DT; const f = 900 * (1 - d / 105) + 180; b.vx += dx / d * f * DT; b.vy += dy / d * f * DT; } if (round(b, t.x, t.y, MOON, 0.8) >= 0) { s.hit = g.tick; b.hits++; b.run = 0; tell(g, 'bar', b.x, b.y, 80); } break; }
      case 'door': if (b.wait <= 0 && b.doors < 4) for (const [x, y, tx, ty] of [[t.x, t.y, t.x2, t.y2], [t.x2, t.y2, t.x, t.y]]) if ((b.x - x) ** 2 + (b.y - y) ** 2 < DOOR * DOOR) { tell(g, 'door', x, y); b.x = tx; b.y = ty; b.wait = 0.3; b.doors++; b.hits++; b.run = 0; s.hit = g.tick; tell(g, 'door', tx, ty); return; } break;
    }
  }
}
function fly(g: Game, b: Ball): boolean {
  b.age += DT;
  if (b.held > 0) { // inside a snow globe
    b.held -= DT; if (b.held > 0) return true;
    const t = g.level.things[b.wait] as Thing & { k: 'globe' }, a = globeAim(t, g.tick); b.wait = 0; b.vx = sin(a) * 440; b.vy = cos(a) * 440; b.ax = b.x; b.ay = b.y; b.at = 0; tell(g, 'shoot', b.x, b.y); return true;
  }
  if (b.wait > 0) b.wait -= DT;
  b.vy += GRAVITY * DT;
  if (b.kind === 'triscuit' && b.age < 8) { // static wears off, or the ball could circle a bulb for ever
    const m = nearest(g, b, 120); if (m) { const dx = m.x - b.x, dy = m.y - b.y, d = Math.sqrt(dx * dx + dy * dy) || 1; b.vx += dx / d * 950 * DT; b.vy += dy / d * 950 * DT; } }
  const v = Math.sqrt(b.vx * b.vx + b.vy * b.vy), top = 720; if (v > top) { b.vx *= top / v; b.vy *= top / v; }
  const y0 = b.y; b.x += b.vx * DT; b.y += b.vy * DT; b.run += v * DT;
  if (b.x < b.r) { b.x = b.r; if (b.vx < 0) { b.vx *= -0.8; tell(g, 'wall', 0, b.y, v); } } else if (b.x > W - b.r) { b.x = W - b.r; if (b.vx > 0) { b.vx *= -0.8; tell(g, 'wall', W, b.y, v); } }
  if (b.y < CEILING + b.r && b.vy < 0) { b.y = CEILING + b.r; b.vy *= -0.6; tell(g, 'wall', b.x, b.y, v); } // the underside of the perch
  if (b.ghost && (b.y > b.ghost || b.y > RIM - 30)) b.ghost = 0;
  if (!b.ghost && b.age < 20) {
    things(g, b); if (b.held > 0) return true;
    for (const o of g.bulbs) {
      if (o.lit === 2) continue; const dy = b.y - o.y, reach = BULB + b.r; if (dy > reach || dy < -reach) continue; const dx = b.x - o.x; if (dx * dx + dy * dy >= reach * reach) continue;
      if (b.plough > 0 && !o.lit && ready(g, o)) { b.plough--; light(g, o, b); o.lit = 2; b.hits++; b.run = 0; b.vx *= 0.97; b.vy *= 0.97; continue; }
      const hit = round(b, o.x, o.y, BULB, 0.86, o.vx, o.vy); if (hit < 0) continue;
      if (!light(g, o, b) && hit > 40) tell(g, 'tap', o.x, o.y, hit, o); b.hits++; b.run = 0;
      if (b.kind === 'lene' && b.hits === 1) { b.kind = ''; for (const a of [b.vx > 0 ? -0.7 : 0.7]) { const c = cos(a), s = sin(a), n = ball(b.x, b.y, b.vx * c - b.vy * s, b.vx * s + b.vy * c, '', 6); n.hits = 1; n.age = b.age; g.flight.push(n); } tell(g, 'split', b.x, b.y); }
    }
  }
  // Never stuck: first the bulbs it already lit let it by, and then everything does.
  if ((b.x - b.ax) ** 2 + (b.y - b.ay) ** 2 > 17 * 17) { b.ax = b.x; b.ay = b.y; b.at = 0; } else b.at += DT;
  if (b.at > 0.8 || b.age > 11) for (const o of g.bulbs) if (o.lit === 1 && (b.age > 11 || (o.x - b.x) ** 2 + (o.y - b.y) ** 2 < 1600)) o.lit = 2;
  if (b.at > 1.8) { b.ghost = b.y + 45; b.at = 0; b.ax = b.x; b.ay = b.y; tell(g, 'slip', b.x, b.y); }
  // The dog.
  const d = g.dog, wide = DOGS[d.who].width / 2;
  if (b.vy > 0 && b.y + b.r >= RIM && y0 + b.r < RIM + 14) {
    if (Math.abs(b.x - d.x) < wide) { g.balls++; g.fetched++; d.happy = 1.4; tell(g, 'fetch', d.x, RIM, g.fetched); return false; }
    if (d.who === 2 && !d.nosed && Math.abs(b.x - (d.x + d.dir * (wide + 12))) < 19) { d.nosed = g.nosedNow = true; b.vy = -470; b.vx = (200 - b.x) * 0.5; b.run = 0; b.at = 0; tell(g, 'nose', b.x, b.y); return true; }
  }
  if (b.y > SNOW) { tell(g, 'land', b.x, SNOW); return false; }
  return true;
}
function trot(g: Game) {
  const d = g.dog, info = DOGS[d.who], edge = info.width / 2 + 34; let speed = info.speed;
  if (d.who === 1) { const b = g.flight.filter(b => b.vy > 0 && b.y > 330).sort((p, q) => q.y - p.y)[0]; if (b) { const gap = b.x - d.x; if (Math.abs(gap) > 8) d.dir = gap > 0 ? 1 : -1; speed = Math.abs(gap) > 8 ? 135 : 0; } }
  d.speed += (speed - d.speed) * 0.06; d.x += d.dir * d.speed * DT; if (d.happy > 0) d.happy -= DT;
  if (d.x > W - edge) { d.x = W - edge; d.dir = -1; } else if (d.x < edge) { d.x = edge; d.dir = 1; }
}
export function step(g: Game) {
  g.tick++; place(g); trot(g);
  if (g.flight.length) g.calm += DT;
  for (let i = g.sparks.length - 1; i >= 0; i--) if (g.sparks[i].at <= g.tick) { light(g, g.bulbs[g.sparks[i].b], null, true); g.sparks.splice(i, 1); }
  g.state.forEach((s, i) => { if (!s.fall) return; const t = g.level.things[i] as Thing & { k: 'ice' }, was = s.fall; s.fall += 300 * DT; for (const o of g.bulbs) if (!o.lit && Math.abs(o.x - t.x) < 13 && o.y > was + t.len - 12 && o.y < s.fall + t.len) light(g, o, null, true); if (s.fall > SNOW - t.len) s.fall = 0; });
  if (!g.flight.length) return;
  const flying = g.flight; g.flight = []; const still = flying.filter(b => fly(g, b)); g.flight = still.concat(g.flight);
  if (!g.flight.length) g.flight = []; else return;
  finish(g);
}
/** After the last ball of a throw: whatever still has to light does so at once, and the lit bulbs step back into the picture. */
function finish(g: Game) {
  while (g.sparks.length) light(g, g.bulbs[g.sparks.shift()!.b], null, true);
  g.state.forEach((s, i) => { if (s.fall) { const t = g.level.things[i]; for (const o of g.bulbs) if (!o.lit && Math.abs(o.x - t.x) < 13 && o.y > s.fall) light(g, o, null, true); s.fall = 0; } });
  for (const b of g.bulbs) if (b.lit === 1) b.lit = 2;
  g.inRow = g.fetched ? g.inRow + 1 : 0; tell(g, 'end', 0, 0, g.chain);
  if (!g.over && g.balls < 1) { g.over = 'out'; tell(g, 'out', 0, 0); }
}
/** Where a throw would go from here, up to `hits` touches. The very same rules, on a copy. */
export function peek(g: Game, angle: number, hits: number, trick = false, seconds = 4): Pt[] {
  const c = copy(g), out: Pt[] = []; c.quiet = true; if (!toss(c, angle, trick)) return out;
  for (let i = 0; i < seconds * 120 && c.flight.length; i++) {
    step(c); const b = c.flight[0]; if (!b) break; if (i % 3 === 0) out.push([b.x, b.y]); if (b.hits >= hits) { for (let k = 0; k < 7 && c.flight.length; k++) { step(c); if (c.flight[0]) out.push([c.flight[0].x, c.flight[0].y]); } break; }
  }
  return out;
}
