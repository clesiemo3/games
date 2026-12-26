// The rules of one run: steering, growing, targets, bombs, time and stars. No drawing here.
import { len } from './random.ts';
import { KINDS, MAX_SIZE, RADII, STEPS } from './kinds.ts';
import { DT, World, type Body, type Hole, type Rect } from './physics.ts';
import type { Stage } from './layout.ts';
import type { Perk } from './holes.ts';

export const BOMB_COST = 10, CLOCK_GIFT = 8, MAGNET_TIME = 5, SURGE_TIME = 1.5;
/** Big maps: seconds without a find before an arrow helps, and the side of one square of the small map. */
export const AID = 30, SQUARE = 2;
const WOUND = 1.6; // seconds a clockwork mouse runs before it stops to wind up
/** Share of the clock still left that earns three and two stars. */
export const STARS = [0.35, 0.15];
export type Happening =
  | { t: 'eat'; id: string; x: number; z: number; target: boolean }
  | { t: 'bomb'; x: number; z: number; forgiven: boolean; cost: number }
  | { t: 'grow'; size: number } | { t: 'blocked'; id: string; body: Body } | { t: 'gate'; index: number }
  | { t: 'clock' } | { t: 'magnet' } | { t: 'surge' } | { t: 'found'; id: string } | { t: 'aid' } | { t: 'land'; hard: number } | { t: 'done'; won: boolean };

export class Run {
  world: World; hole: Hole; stage: Stage; perk: Perk; relaxed: boolean;
  ox: number; oz: number; // where the hole was one step ago
  time: number; total: number; clock = 0; xp = 0; eaten = 0; bombs = 0; stun = 0; magnet = 0; clocks = 0;
  need: Record<string, number>; open: boolean[]; over: 'won' | 'lost' | null = null;
  happenings: Happening[] = [];
  private grunt = 0; private pulls = 0;
  /** Is the first bomb still harmless? */
  spare: boolean;
  // Big maps: which squares have been on screen, which things, and how long since anything wanted turned up.
  seen: Uint8Array = new Uint8Array(0); cols = 0; rows = 0; spotted = new Set<Body>(); quiet = 0; aided = 0;
  squint = 1; // how much of the screen counts as looked at; only the automatic player sets it
  private looked = 0; private tall: Body[] = []; private shy: { b: Body; wind: number; rest: number }[] = [];
  constructor(stage: Stage, perk: Perk = {}, relaxed = false) {
    this.stage = stage; this.perk = perk; this.relaxed = relaxed;
    const w = this.world = new World(stage.w, stage.d);
    for (const p of stage.puts) { const b = w.add(p.id, p.x, p.z, p.y, p.yaw); if (p.path) { b.path = p.path; b.speed = p.speed ?? 1; } if (p.holds) { b.holds = w.add(p.holds, p.x, p.z); b.holds.gone = true; } }
    w.big = !!stage.search;
    for (const b of w.bodies) if (b.kind.id === 'mouse' && !b.path) this.shy.push({ b, wind: WOUND, rest: 0 });
    if (stage.search) { this.cols = Math.ceil(stage.w / SQUARE); this.rows = Math.ceil(stage.d / SQUARE); this.seen = new Uint8Array(this.cols * this.rows); this.tall = w.bodies.filter(b => b.kind.h > 1.9); }
    w.walls = [...stage.walls, ...stage.gates];
    this.open = stage.gates.map(() => false);
    this.hole = { x: stage.startX, z: stage.startZ, vx: 0, vz: 0, r: 0, size: 1, pull: 0 };
    this.ox = this.hole.x; this.oz = this.hole.z;
    this.hole.r = this.radius();
    this.total = stage.time; this.time = stage.time + (perk.time ?? 0);
    this.need = { ...stage.need };
    this.spare = !!perk.forgive;
    if (perk.head) this.xp = perk.head;
    if (stage.search) this.look();
  }
  private radius() { return RADII[this.hole.size - 1] * (1 + (this.perk.reach ?? 0)); }
  get speed() { return (3.9 + this.hole.r * 0.9) * (1 + (this.perk.speed ?? 0)); }
  get left() { return Object.values(this.need).reduce((a, b) => a + b, 0); }
  /** Is this the plain hole, with no twist to help? */
  get plain() { return !Object.keys(this.perk).length; }
  /** The biggest this hole can get here. */
  get most() { return this.stage.most ?? MAX_SIZE; }
  /** Bites towards the next pull of a hole that pulls every so often: the ring around it shows exactly this. */
  get bites() { return this.perk.surge ? this.pulls % this.perk.surge : 0; }
  /** How far along the way to the next size, 0 to 1. */
  get progress() { const s = this.hole.size; return s >= this.most ? 1 : Math.min(1, (this.xp - STEPS[s - 1]) / (STEPS[s] - STEPS[s - 1])); }
  get stars() { if (this.over !== 'won' || this.relaxed) return 0; const f = this.time / this.total; return f >= STARS[0] ? 3 : f >= STARS[1] ? 2 : 1; }

  /** One 1/120 s step. sx, sz: which way and how hard the player steers, length 0 to 1. */
  step(sx: number, sz: number) {
    const h = this.hole, { stage } = this;
    this.ox = h.x; this.oz = h.z;
    const l = len(sx, sz); if (l > 1) { sx /= l; sz /= l; }
    let top = this.over ? 0 : this.speed, px = 0, pz = 0;
    if (this.stun > 0) { this.stun -= DT; top *= 0.25; }
    if (!this.perk.sure) {
      for (const p of stage.puddles) if ((h.x - p.x) ** 2 + (h.z - p.z) ** 2 < p.r * p.r) { top *= 0.42; break; }
      for (const c of stage.currents) if (h.x > c.x0 && h.x < c.x1 && h.z > c.z0 && h.z < c.z1) { px += c.fx; pz += c.fz; }
    }
    // Quick to answer the finger, but never jerky. On ice it takes a while to turn.
    let grip = 13;
    if (!this.perk.sure && stage.ice) for (const p of stage.ice) if ((h.x - p.x) ** 2 + (h.z - p.z) ** 2 < p.r * p.r) { grip = 1.5; break; }
    const k = 1 - Math.exp(-DT * grip);
    h.vx += (sx * top + (this.over ? 0 : px) - h.vx) * k; h.vz += (sz * top + (this.over ? 0 : pz) - h.vz) * k;
    let x = h.x + h.vx * DT, z = h.z + h.vz * DT;
    const body = Math.min(h.r, 1.6), ex = stage.w / 2 - 0.35, ez = stage.d / 2 - 0.35;
    const out = (r: Rect) => {
      const cx = Math.max(r.x0, Math.min(r.x1, x)), cz = Math.max(r.z0, Math.min(r.z1, z)), dx = x - cx, dz = z - cz, d = len(dx, dz);
      if (d >= body) return;
      if (d > 1e-6) { x = cx + dx / d * body; z = cz + dz / d * body; }
      else { const a = x - r.x0, b = r.x1 - x, c = z - r.z0, e = r.z1 - z, m = Math.min(a, b, c, e); if (m === a) x = r.x0 - body; else if (m === b) x = r.x1 + body; else if (m === c) z = r.z0 - body; else z = r.z1 + body; }
    };
    for (const w of stage.walls) out(w);
    stage.gates.forEach((g, i) => { if (!this.open[i]) out(g); });
    x = Math.max(-ex, Math.min(ex, x)); z = Math.max(-ez, Math.min(ez, z));
    h.vx = (x - h.x) / DT; h.vz = (z - h.z) / DT; h.x = x; h.z = z;
    h.r += (this.radius() - h.r) * (1 - Math.exp(-DT * 9));
    if (this.magnet > 0) this.magnet -= DT;
    h.pull = this.over ? 0 : this.magnet > 0 ? 2.6 : this.perk.pull ?? 0;
    if (this.shy.length) this.scurry();
    this.world.step(h, b => this.swallow(b));
    if (this.world.thud) { this.happenings.push({ t: 'land', hard: this.world.thud }); this.world.thud = 0; }
    if (this.over) return;
    this.clock += DT;
    if (stage.search && (this.looked -= DT) < 0) { this.looked = 0.2; this.look(); }
    if (stage.search) { const before = this.quiet < this.patience; this.quiet += DT; if (before && this.quiet >= this.patience && this.aid) { this.aided++; this.happenings.push({ t: 'aid' }); } }
    if ((this.grunt -= DT) < 0) for (const b of this.world.bodies)
      if (!b.gone && b.kind.size > h.size && b.y - b.up < 0.3 && (b.x - h.x) ** 2 + (b.z - h.z) ** 2 < h.r * h.r) { this.grunt = 1.4; this.happenings.push({ t: 'blocked', id: b.kind.id, body: b }); break; }
    if (!this.relaxed) { this.time -= DT; if (this.time <= 0) { this.time = 0; this.end(false); } }
  }
  /** Clockwork mice run from the hole, but not as fast as it moves, and they have to wind up again. */
  private scurry() {
    const h = this.hole;
    for (const s of this.shy) {
      const b = s.b; if (b.gone || b.falling) continue;
      const dx = b.x - h.x, dz = b.z - h.z, d = len(dx, dz) || 1;
      if (s.rest > 0) { s.rest -= DT; continue; }
      if (d > h.r + 3.2) { s.wind = Math.min(WOUND, s.wind + DT); continue; }
      if (d < h.r * 0.8 || b.y > b.hy + 0.1) continue;
      if ((s.wind -= DT) <= 0) { s.rest = 1.1; s.wind = WOUND; continue; }
      this.world.wake(b); b.still = 0;
      // Along the edge rather than straight into it.
      let ax = dx / d, az = dz / d; const ex = this.stage.w / 2 - 0.8, ez = this.stage.d / 2 - 0.8;
      if (b.x * ax > 0 && Math.abs(b.x) > ex) { ax = 0; az = Math.sign(az) || 1; } if (b.z * az > 0 && Math.abs(b.z) > ez) { az = 0; ax = Math.sign(ax) || 1; }
      b.vx = ax * 3; b.vz = az * 3; b.wx = b.wy = b.wz = 0; b.qx = b.qz = 0; b.turn(Math.atan2(ax, az));
    }
  }
  /** How far the player can see on an upright phone: sideways, up and down. Wider screens show more, which only helps. */
  get sight(): [number, number, number] { const w = this.squint * (8.4 + 3.5 * (this.hole.r - 0.7)) / 2 * (1 + (this.perk.wide ?? 0)), dim = this.stage.dim; if (dim) { const r = Math.min(w, this.hole.r + dim); return [r, r, r]; } return [w - 0.2, w * 1.35, w * 1.5]; }
  /** Notes down what is on screen now. What stands behind something tall counts only from close by. */
  private look() {
    const h = this.hole, [sx, up, down] = this.sight, { w, d } = this.stage, dim = !!this.stage.dim;
    const inside = (x: number, z: number, more = 0) => { const dx = Math.abs(x - h.x), dz = z - h.z; return dim ? dx * dx + dz * dz < (sx + more) ** 2 : dx < sx + more && dz > -up - more && dz < down + more; };
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) { const i = r * this.cols + c; if (!this.seen[i] && inside(Math.min(w / 2 - 0.5, (c + 0.5) * SQUARE - w / 2), Math.min(d / 2 - 0.5, (r + 0.5) * SQUARE - d / 2))) this.seen[i] = 1; }
    for (const b of this.world.bodies) {
      if (b.gone || this.spotted.has(b) || !inside(b.x, b.z, -0.3)) continue;
      const near = (b.x - h.x) ** 2 + (b.z - h.z) ** 2 < (h.r + 3) ** 2;
      if (!near && b.kind.h < 2 && this.tall.some(o => !o.gone && o !== b && o.z > b.z && o.z - b.z < o.hz + o.kind.h * 0.6 && Math.abs(o.x - b.x) < o.hx * 0.8)) continue;
      this.spotted.add(b); if (this.wanted(b)) this.quiet = Math.min(this.quiet, 0);
    }
  }
  /** Is it on the cards, or does it hide something that is? */
  wanted(b: Body): boolean { return (this.need[b.kind.id] ?? 0) > 0 || !!b.holds && (this.need[b.holds.kind.id] ?? 0) > 0; }
  /** How much of a big map has been on screen, 0 to 1. */
  get explored() { return this.seen.length ? this.seen.reduce((a, b) => a + b, 0) / this.seen.length : 0; }
  private get patience() { return this.perk.keen ? AID / 2 : AID; }
  /** After a long while without a find, the way to the nearest wanted thing. It stays until something is found. */
  get aid(): Body | null {
    if (!this.stage.search || this.over || this.quiet < this.patience) return null;
    let best = 1e9, to: Body | null = null;
    for (const b of this.world.bodies) if (!b.gone && !b.falling && this.wanted(b)) { const d = len(b.x - this.hole.x, b.z - this.hole.z) + (b.kind.size > this.hole.size ? 60 : 0); if (d < best) { best = d; to = b; } }
    return to;
  }
  private swallow(b: Body) {
    const id = b.kind.id, x = b.x, z = b.z;
    if (this.over) return;
    if (b.holds) { this.world.reveal(b.holds, this.hole); if (this.stage.search) this.spotted.add(b.holds); this.quiet = 0; this.happenings.push({ t: 'found', id: b.holds.kind.id }); b.holds = null; }
    if (id === 'bomb') {
      this.bombs++;
      const forgiven = this.spare, cost = forgiven || this.relaxed ? 0 : BOMB_COST; this.spare = false;
      if (!forgiven) { this.stun = 0.8; this.time = Math.max(0.01, this.time - cost); }
      this.happenings.push({ t: 'bomb', x, z, forgiven, cost });
      return;
    }
    if (id === 'clock') { this.time += CLOCK_GIFT; this.clocks++; this.happenings.push({ t: 'clock' }); }
    if (id === 'magnet') { this.magnet = MAGNET_TIME; this.happenings.push({ t: 'magnet' }); }
    this.eaten++; this.xp += b.kind.xp;
    if (this.perk.surge && ++this.pulls % this.perk.surge === 0) { this.magnet = Math.max(this.magnet, SURGE_TIME); this.happenings.push({ t: 'surge' }); }
    const target = (this.need[id] ?? 0) > 0;
    if (target) { this.need[id]--; this.quiet = 0; }
    this.happenings.push({ t: 'eat', id, x, z, target });
    while (this.hole.size < this.most && this.xp >= STEPS[this.hole.size]) this.grow();
    if (target && this.left === 0) this.end(true);
  }
  private grow() {
    this.hole.size++;
    this.happenings.push({ t: 'grow', size: this.hole.size });
    this.stage.gates.forEach((g, i) => { if (!this.open[i] && this.hole.size >= g.size) { this.open[i] = true; this.world.walls = this.world.walls.filter(w => w !== g); this.happenings.push({ t: 'gate', index: i }); } });
  }
  end(won: boolean) { if (this.over) return; this.over = won ? 'won' : 'lost'; this.happenings.push({ t: 'done', won }); }
}
/** What is wrong with a stage, if anything. Used by the tests. */
export function faults(s: Stage) {
  const bad: string[] = [], have: Record<string, number> = {};
  for (const p of s.puts) for (const id of p.holds ? [p.id, p.holds] : [p.id]) have[id] = (have[id] ?? 0) + 1;
  for (const [id, n] of Object.entries(s.need)) { if (!KINDS[id]) bad.push(`no such thing: ${id}`); if ((have[id] ?? 0) < n) bad.push(`needs ${n} ${id}, has ${have[id] ?? 0}`); }
  // Can it always grow enough? Count only what fits at each size, and expect some to spare.
  const top = Math.max(...Object.keys(s.need).map(id => KINDS[id].size));
  if (s.most && top > s.most) bad.push(`needs size ${top}, but the hole stops at ${s.most}`);
  for (const p of s.puts) if (p.holds && KINDS[p.holds].size > KINDS[p.id].size) bad.push(`${p.holds} is too big to hide in ${p.id}`);
  for (let size = 1; size < top; size++) {
    const food = s.puts.reduce((t, p) => t + (KINDS[p.id].size <= size ? KINDS[p.id].xp : 0), 0);
    if (food < STEPS[size] * 1.25) bad.push(`only ${food} growth to be had at size ${size}, wants ${STEPS[size] * 1.25}`);
  }
  for (const [i, p] of s.puts.entries()) {
    const k = KINDS[p.id], f = k.w / 2;
    if (Math.abs(p.x) + Math.min(f, k.d / 2) > s.w / 2 + 0.01 || Math.abs(p.z) + Math.min(f, k.d / 2) > s.d / 2 + 0.01) bad.push(`${p.id} ${i} is off the edge at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
    for (const r of [...s.walls, ...s.gates]) if (p.x > r.x0 - 0.3 && p.x < r.x1 + 0.3 && p.z > r.z0 - 0.3 && p.z < r.z1 + 0.3) bad.push(`${p.id} ${i} is in a wall at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
    if (p.id === 'bomb' && len(p.x - s.startX, p.z - s.startZ) < 3) bad.push('a bomb is too near the start');
    for (let j = 0; j < i; j++) {
      const q = s.puts[j], o = KINDS[q.id];
      if (p.y + 0.001 >= q.y + o.h || q.y + 0.001 >= p.y + k.h) continue;
      if (len(p.x - q.x, p.z - q.z) < (Math.min(k.w, k.d) + Math.min(o.w, o.d)) / 2 * 0.97) bad.push(`${p.id} ${i} and ${q.id} ${j} overlap at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
    }
  }
  // Whatever walks or rolls must not pass through things that stand still.
  for (const [i, p] of s.puts.entries()) if (p.path) for (const [j, q] of s.puts.entries()) if (!q.path && q.y < KINDS[p.id].h) {
    const near = Math.min(...p.path.map((a, n) => {
      const b = p.path![(n + 1) % p.path!.length], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((q.x - a[0]) * dx + (q.z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
      return len(a[0] + dx * t - q.x, a[1] + dz * t - q.z);
    }));
    const k = KINDS[p.id], o = KINDS[q.id];
    if (near < (Math.min(k.w, k.d) + Math.min(o.w, o.d)) / 2 * 0.97) bad.push(`${p.id} ${i} passes through ${q.id} ${j} at ${q.x.toFixed(1)}, ${q.z.toFixed(1)}`);
  }
  return bad;
}
