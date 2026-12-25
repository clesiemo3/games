// The rules of one run: steering, growing, targets, bombs, time and stars. No drawing here.
import { len } from './random.ts';
import { KINDS, MAX_SIZE, RADII, STEPS } from './kinds.ts';
import { DT, World, type Body, type Hole, type Rect } from './physics.ts';
import type { Stage } from './layout.ts';
import type { Perk } from './holes.ts';

export const BOMB_COST = 10, CLOCK_GIFT = 8, MAGNET_TIME = 5;
/** Share of the clock still left that earns three and two stars. */
export const STARS = [0.35, 0.15];
export type Happening =
  | { t: 'eat'; id: string; x: number; z: number; target: boolean }
  | { t: 'bomb'; x: number; z: number; forgiven: boolean; cost: number }
  | { t: 'grow'; size: number } | { t: 'blocked'; id: string; body: Body } | { t: 'gate'; index: number }
  | { t: 'clock' } | { t: 'magnet' } | { t: 'land'; hard: number } | { t: 'done'; won: boolean };

export class Run {
  world: World; hole: Hole; stage: Stage; perk: Perk; relaxed: boolean;
  ox: number; oz: number; // where the hole was one step ago
  time: number; total: number; clock = 0; xp = 0; eaten = 0; bombs = 0; stun = 0; magnet = 0;
  need: Record<string, number>; open: boolean[]; over: 'won' | 'lost' | null = null;
  happenings: Happening[] = [];
  private spare: boolean; private grunt = 0; private pulls = 0;
  constructor(stage: Stage, perk: Perk = {}, relaxed = false) {
    this.stage = stage; this.perk = perk; this.relaxed = relaxed;
    const w = this.world = new World(stage.w, stage.d);
    for (const p of stage.puts) { const b = w.add(p.id, p.x, p.z, p.y, p.yaw); if (p.path) { b.path = p.path; b.speed = p.speed ?? 1; } }
    w.walls = [...stage.walls, ...stage.gates];
    this.open = stage.gates.map(() => false);
    this.hole = { x: stage.startX, z: stage.startZ, vx: 0, vz: 0, r: 0, size: 1, pull: 0 };
    this.ox = this.hole.x; this.oz = this.hole.z;
    this.hole.r = this.radius();
    this.total = stage.time; this.time = stage.time + (perk.time ?? 0);
    this.need = { ...stage.need };
    this.spare = !!perk.forgive;
    if (perk.head) this.xp = perk.head;
  }
  private radius() { return RADII[this.hole.size - 1] * (1 + (this.perk.reach ?? 0)); }
  get speed() { return (3.9 + this.hole.r * 0.9) * (1 + (this.perk.speed ?? 0)); }
  get left() { return Object.values(this.need).reduce((a, b) => a + b, 0); }
  /** How far along the way to the next size, 0 to 1. */
  get progress() { const s = this.hole.size; return s >= MAX_SIZE ? 1 : Math.min(1, (this.xp - STEPS[s - 1]) / (STEPS[s] - STEPS[s - 1])); }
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
    // Quick to answer the finger, but never jerky.
    const k = 1 - Math.exp(-DT * 13);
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
    this.world.step(h, b => this.swallow(b));
    if (this.world.thud) { this.happenings.push({ t: 'land', hard: this.world.thud }); this.world.thud = 0; }
    if (this.over) return;
    this.clock += DT;
    if ((this.grunt -= DT) < 0) for (const b of this.world.bodies)
      if (!b.gone && b.kind.size > h.size && b.y - b.up < 0.3 && (b.x - h.x) ** 2 + (b.z - h.z) ** 2 < h.r * h.r) { this.grunt = 1.4; this.happenings.push({ t: 'blocked', id: b.kind.id, body: b }); break; }
    if (!this.relaxed) { this.time -= DT; if (this.time <= 0) { this.time = 0; this.end(false); } }
  }
  private swallow(b: Body) {
    const id = b.kind.id, x = b.x, z = b.z;
    if (this.over) return;
    if (id === 'bomb') {
      this.bombs++;
      const forgiven = this.spare, cost = forgiven || this.relaxed ? 0 : BOMB_COST; this.spare = false;
      if (!forgiven) { this.stun = 0.8; this.time = Math.max(0.01, this.time - cost); }
      this.happenings.push({ t: 'bomb', x, z, forgiven, cost });
      return;
    }
    if (id === 'clock') { this.time += CLOCK_GIFT; this.happenings.push({ t: 'clock' }); }
    if (id === 'magnet') { this.magnet = MAGNET_TIME; this.happenings.push({ t: 'magnet' }); }
    this.eaten++; this.xp += b.kind.xp;
    if (this.perk.surge && ++this.pulls % this.perk.surge === 0) this.magnet = Math.max(this.magnet, 1.5);
    const target = (this.need[id] ?? 0) > 0;
    if (target) this.need[id]--;
    this.happenings.push({ t: 'eat', id, x, z, target });
    while (this.hole.size < MAX_SIZE && this.xp >= STEPS[this.hole.size]) this.grow();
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
  for (const p of s.puts) have[p.id] = (have[p.id] ?? 0) + 1;
  for (const [id, n] of Object.entries(s.need)) { if (!KINDS[id]) bad.push(`no such thing: ${id}`); if ((have[id] ?? 0) < n) bad.push(`needs ${n} ${id}, has ${have[id] ?? 0}`); }
  // Can it always grow enough? Count only what fits at each size, and expect some to spare.
  const top = Math.max(...Object.keys(s.need).map(id => KINDS[id].size));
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
