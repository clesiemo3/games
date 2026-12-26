// Acts out the steps from rules.ts on one see-through canvas over the whole screen. It never decides anything.
import { Art, pictureOf, tray, UNITS } from './art.ts';
import type { Goal, Piece, State, Step, Tally } from './rules.ts';
import type { Theme } from './themes/index.ts';
import { chance } from './themes/kit.ts';
import { play } from './sound.ts';

type Sprite = { id: number; p: Piece; x: number; y: number; sx: number; sy: number; turn: number; a: number; flash: number; top: number };
type Job = { start: number; length: number; run: (q: number) => void; end: () => void };
type Bit = { x: number; y: number; vx: number; vy: number; life: number; age: number; r: number; color: string; heavy: number };
type Word = { text: string; x: number; y: number; age: number; life: number; size: number };
type Flyer = { key: string; x: number; y: number; x1: number; y1: number; bend: number; age: number; life: number; land: () => void };
type Flash = { t: 'row' | 'col' | 'puff' | 'big' | 'wild'; i: number; to?: number[]; age: number; life: number };
const POP = 46; // milliseconds between waves of a blast
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const soft = (q: number) => q * q * (3 - 2 * q);

export class View {
  canvas: HTMLCanvasElement; back: HTMLCanvasElement; theme: Theme; art: Art;
  cell = 40; left = 0; top = 0; w = 8; h = 8; dpr = 1; board = false; speed = 1;
  floor: number[] = []; cover: number[] = []; block: number[] = []; lock: number[] = [];
  crate: number[] = []; bell: number[] = []; guest: number[] = []; spot: number[] = []; belt: number[] = [];
  private hops = new Map<number, { from: number; t: number }>(); // a visitor on its way, by where it lands
  sprites = new Map<number, Sprite>();
  selected = 0; held: { id: number; dx: number; dy: number } | null = null; hint: { a: number; b: number; hand: boolean; since: number } | null = null; armed = false;
  onTally: (t: Tally) => void = () => {};
  goalSpot: (g: { t: Goal['t']; k?: number }) => { x: number; y: number; hit: () => void } | null = () => null;
  onSay: (text: string) => void = () => {};
  private now = 0; private last = 0; private jobs: Job[] = []; private bits: Bit[] = []; private words: Word[] = []; private flyers: Flyer[] = []; private flashes: Flash[] = [];
  private plate: HTMLCanvasElement | null = null; private shake = 0; private act = 0; private nudge = 0;

  constructor(canvas: HTMLCanvasElement, back: HTMLCanvasElement, theme: Theme) {
    this.canvas = canvas; this.back = back; this.theme = theme; this.art = new Art(theme, 80);
    requestAnimationFrame(this.frame);
  }
  // ---- setting up ----
  setTheme(theme: Theme) { this.theme = theme; this.art.drop(); this.art = new Art(theme, this.cell * this.dpr); this.plate = null; this.size(); }
  size() {
    this.dpr = Math.min(devicePixelRatio || 1, 2);
    const w = innerWidth, h = innerHeight;
    for (const c of [this.canvas, this.back]) { const W = Math.round(w * this.dpr), H = Math.round(h * this.dpr); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } }
    const g = this.back.getContext('2d')!; g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); this.theme.background(g, w, h);
  }
  place(area: DOMRect) {
    const cell = Math.floor(Math.min((area.width - 14) / this.w, (area.height - 16) / this.h, 66) * 2) / 2;
    this.left = Math.round(area.left + (area.width - cell * this.w) / 2); this.top = Math.round(area.top + (area.height - cell * this.h) / 2);
    if (cell !== this.cell || this.art.size !== Math.round(cell * this.dpr)) { this.cell = cell; this.art.drop(); this.art = new Art(this.theme, cell * this.dpr); this.plate = null; }
  }
  show(s: State) {
    this.act++; this.jobs = []; this.flyers = []; this.flashes = []; this.words = []; this.bits = []; this.speed = 1; this.selected = 0; this.held = null; this.hint = null; this.armed = false; this.shake = 0;
    this.w = s.w; this.h = s.h; this.floor = s.floor.slice(); this.cover = s.cover.slice(); this.block = s.block.slice(); this.lock = s.lock.slice(); this.plate = null;
    this.crate = s.crate?.slice() ?? []; this.bell = s.bell?.slice() ?? []; this.guest = s.guest?.slice() ?? []; this.spot = s.spot?.slice() ?? []; this.belt = s.belt?.slice() ?? []; this.hops.clear(); this.board = true;
    this.sprites.clear();
    s.pieces.forEach((p, i) => { if (p) this.add(p, i % s.w, Math.floor(i / s.w)); });
    if (!calm.matches) for (const q of this.sprites.values()) { q.sx = q.sy = 0; void this.after((q.x + q.y) * 22, () => this.tween(230, t => { q.sx = q.sy = t < 0.7 ? t / 0.7 * 1.12 : 1.12 - (t - 0.7) / 0.3 * 0.12; })); }
  }
  /** Makes sure the picture matches the rules after acting something out. Returns what was wrong, for tests. */
  sync(s: State) {
    const wrong: string[] = [], live = new Set<number>();
    s.pieces.forEach((p, i) => {
      if (!p) return; live.add(p.id);
      const x = i % s.w, y = Math.floor(i / s.w), q = this.sprites.get(p.id) ?? (wrong.push(`missing ${p.id}`), this.add(p, x, y));
      if (Math.abs(q.x - x) > 0.01 || Math.abs(q.y - y) > 0.01 || pictureOf(q.p) !== pictureOf(p)) { wrong.push(`${p.id} at ${q.x},${q.y} ${pictureOf(q.p)} should be ${x},${y} ${pictureOf(p)}`); q.x = x; q.y = y; q.p = p; }
      q.a = 1; q.top = 0;
    });
    for (const id of [...this.sprites.keys()]) if (!live.has(id)) { wrong.push(`extra ${id}`); this.sprites.delete(id); }
    for (const k of ['cover', 'block', 'lock', 'crate', 'bell', 'guest', 'spot'] as const) { const now = s[k] ?? []; if (this[k].join() !== now.join()) { wrong.push(k); this[k] = now.slice(); } }
    this.hops.clear();
    return wrong;
  }
  hide() { this.act++; this.board = false; this.sprites.clear(); this.jobs = []; this.flyers = []; this.flashes = []; this.words = []; }
  private add(p: Piece, x: number, y: number) {
    const q: Sprite = { id: p.id, p, x, y, sx: 1, sy: 1, turn: 0, a: 1, flash: 0, top: 0 };
    this.sprites.set(p.id, q); return q;
  }
  // ---- places ----
  center(i: number) { return { x: this.left + (i % this.w + 0.5) * this.cell, y: this.top + (Math.floor(i / this.w) + 0.5) * this.cell }; }
  cellAt(x: number, y: number) { const cx = Math.floor((x - this.left) / this.cell), cy = Math.floor((y - this.top) / this.cell); return cx < 0 || cy < 0 || cx >= this.w || cy >= this.h ? -1 : cy * this.w + cx; }
  /** The piece nearest a finger, even while things are falling. */
  pieceAt(x: number, y: number) {
    let best = 0, near = 0.75;
    for (const q of this.sprites.values()) { const d = Math.hypot((x - this.left) / this.cell - q.x - 0.5, (y - this.top) / this.cell - q.y - 0.5); if (d < near) { near = d; best = q.id; } }
    return best;
  }
  // ---- time ----
  /** Runs for some milliseconds. If the board is left meanwhile, it simply never finishes. */
  tween(length: number, run: (q: number) => void) { return new Promise<void>(end => this.jobs.push({ start: this.now, length: Math.max(1, length), run, end })); }
  after(ms: number, then: () => void) { return this.tween(ms, () => {}).then(then); }
  private frame = (time: number) => {
    requestAnimationFrame(this.frame);
    const dt = Math.min(50, time - this.last); this.last = time;
    if (document.hidden) return;
    this.now += dt * this.speed;
    const jobs = this.jobs; this.jobs = [];
    const live: Job[] = [];
    for (const j of jobs) { const q = Math.min(1, (this.now - j.start) / j.length); if (q >= 0) j.run(q); if (q >= 1) j.end(); else live.push(j); }
    this.jobs = live.concat(this.jobs);
    this.move(dt / 1000); this.draw(time / 1000);
  };
  private move(s: number) {
    const fast = s * Math.max(1, this.speed);
    for (const b of this.bits) { b.age += fast; b.x += b.vx * fast; b.y += b.vy * fast; b.vy += b.heavy * fast; b.vx *= 1 - 1.6 * fast; }
    this.bits = this.bits.filter(b => b.age < b.life);
    for (const w of this.words) w.age += s; this.words = this.words.filter(w => w.age < w.life);
    for (const f of this.flashes) f.age += fast; this.flashes = this.flashes.filter(f => f.age < f.life);
    for (const f of this.flyers) { f.age += fast; if (f.age >= f.life) f.land(); } this.flyers = this.flyers.filter(f => f.age < f.life);
    this.shake = Math.max(0, this.shake - s * 26);
    if (this.board && !this.hint && !this.jobs.length && !calm.matches && (this.nudge -= s) < 0) { // now and then somebody fidgets, never during a hint: it would look like one
      this.nudge = 4 + Math.random() * 4;
      const all = [...this.sprites.values()], q = all[Math.floor(Math.random() * all.length)];
      if (q) { const way = Math.random() < 0.5 ? 1 : -1, hop = Math.random() < 0.5; void this.tween(480, t => { const k = Math.sin(t * Math.PI); q.turn = hop ? 0 : Math.sin(t * Math.PI * 2) * 0.16 * way; q.sy = 1 + (hop ? k * 0.1 : 0); q.sx = 1 - (hop ? k * 0.07 : 0); }); }
    }
  }
  // ---- effects ----
  private burst(x: number, y: number, color: string, count: number, force = 1) {
    if (calm.matches) count = Math.ceil(count / 4);
    for (let n = 0; n < count && this.bits.length < 260; n++) {
      const a = Math.random() * Math.PI * 2, v = (60 + Math.random() * 170) * force;
      this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50, life: 0.35 + Math.random() * 0.35, age: 0, r: this.cell * (0.05 + Math.random() * 0.07), color, heavy: 420 });
    }
  }
  confetti() {
    if (calm.matches) return;
    for (let n = 0; n < 110; n++) this.bits.push({ x: Math.random() * innerWidth, y: -20 - Math.random() * 120, vx: (Math.random() - 0.5) * 90, vy: 90 + Math.random() * 160, life: 2 + Math.random() * 1.4, age: 0, r: 3 + Math.random() * 4, color: this.theme.pieces[n % 6].color, heavy: 70 });
  }
  say(text: string, x = innerWidth / 2, y = this.top + this.cell * this.h * 0.42, size = 34, life = 1.05) { this.words.push({ text, x, y, age: 0, life, size }); }
  private fly(key: string, i: number, goal: { t: Goal['t']; k?: number }, late: number) {
    const spot = this.goalSpot(goal); if (!spot || calm.matches) return;
    const from = this.center(i);
    void this.after(late, () => { if (this.flyers.length < 40) this.flyers.push({ key, ...from, x1: spot.x, y1: spot.y, bend: (Math.random() - 0.5) * 130, age: 0, life: 0.42 + Math.random() * 0.16, land: spot.hit }); });
  }
  // ---- acting it out ----
  /** Resolves true when done, or never if the board was left. */
  async play(steps: Step[]) { for (const step of steps) await this.step(step); }
  private step(step: Step): Promise<unknown> {
    switch (step.t) {
      case 'swap': return this.swap(step.a, step.b);
      case 'clear': return this.clear(step);
      case 'fall': return this.fall(step.moves);
      case 'belt': return this.slide(step.moves);
      case 'hop': return this.hop(step.moves);
      case 'turn': {
        step.made.forEach((m, n) => void this.after(n * 45, () => { const q = this.sprites.get(m.p.id); if (!q) return; q.p = m.p; play('make'); const c = this.center(m.i); this.burst(c.x, c.y, '#ffffff', 5, 0.6); void this.tween(220, t => { q.sx = q.sy = 1 + Math.sin(t * Math.PI) * 0.35; q.flash = 1 - t; }); }));
        return this.after(step.made.length * 45 + 200, () => {});
      }
      case 'items': {
        for (const m of step.gone) { const q = this.sprites.get(m.p.id), c = this.center(m.i); if (!q) continue; q.top = 1; this.fly('item', m.i, { t: 'item' }, 170); this.burst(c.x, c.y, '#fff3b0', 14); void this.tween(230, t => { q.y += 0.02; q.sx = q.sy = 1 + Math.sin(t * Math.PI) * 0.4 - t * 0.3; q.a = 1 - t * t; }).then(() => this.sprites.delete(m.p.id)); }
        play('item'); this.onTally(step.tally);
        return this.after(250, () => {});
      }
      case 'mix': {
        play('mix'); this.onSay(this.theme.words.mix); this.say(this.theme.words.mix, undefined, undefined, 28, 1.4);
        for (const m of step.to) {
          const q = this.sprites.get(m.id); if (!q) continue;
          const x = q.x, y = q.y, x1 = m.i % this.w, y1 = Math.floor(m.i / this.w), cx = (this.w - 1) / 2, cy = (this.h - 1) / 2; let turned = false;
          void this.tween(620, t => { const e = soft(t), pull = Math.sin(t * Math.PI) * 0.75; q.x = (x + (x1 - x) * e) * (1 - pull) + cx * pull; q.y = (y + (y1 - y) * e) * (1 - pull) + cy * pull; q.turn = calm.matches ? 0 : Math.sin(t * Math.PI) * 0.8; if (t > 0.5 && !turned) { turned = true; q.p = m.p; } });
        }
        return this.after(660, () => {});
      }
    }
  }
  /** The shelves move along. Whatever goes off one end comes back in at the other. */
  private slide(moves: Extract<Step, { t: 'belt' }>['moves']) {
    play('mix');
    for (const m of moves) {
      const q = this.sprites.get(m.id); if (!q) continue;
      const x0 = m.from % this.w, x1 = m.to % this.w, y = Math.floor(m.to / this.w), way = this.belt[y], round = (x1 - x0) * way < 0;
      void this.tween(330, t => {
        const e = soft(t);
        if (!round) q.x = x0 + (x1 - x0) * e; else { q.x = e < 0.5 ? x0 + way * e : x1 - way * (1 - e); q.a = Math.abs(1 - e * 2); }
        if (t >= 1) { q.x = x1; q.a = 1; }
      });
    }
    return this.after(360, () => {});
  }
  private hop(moves: Extract<Step, { t: 'hop' }>['moves']) {
    for (const m of moves) this.guest[m.from] = 0;
    for (const m of moves) {
      this.guest[m.to] = 1; const h = { from: m.from, t: 0 }; this.hops.set(m.to, h);
      void this.tween(260, t => { h.t = t; }).then(() => this.hops.delete(m.to));
    }
    return this.after(270, () => {});
  }
  private swap(a: number, b: number) {
    const find = (i: number) => [...this.sprites.values()].find(q => Math.abs(q.x - i % this.w) < 0.6 && Math.abs(q.y - Math.floor(i / this.w)) < 0.6 && !q.top && Math.hypot(q.x - i % this.w, q.y - Math.floor(i / this.w)) < 0.6);
    const p = find(a), q = find(b); play('swap');
    if (!p || !q) return Promise.resolve();
    const from = [p.x, p.y, q.x, q.y], ax = a % this.w, ay = Math.floor(a / this.w), bx = b % this.w, by = Math.floor(b / this.w);
    p.top = 1;
    return this.tween(125, t => { const e = soft(t); p.x = from[0] + (bx - from[0]) * e; p.y = from[1] + (by - from[1]) * e; q.x = from[2] + (ax - from[2]) * e; q.y = from[3] + (ay - from[3]) * e; p.sx = p.sy = 1 + Math.sin(t * Math.PI) * 0.12; q.sx = q.sy = 1 - Math.sin(t * Math.PI) * 0.1; }).then(() => { p.top = 0; });
  }
  /** A swap that does nothing: over, and politely back. */
  refuse(id: number, dx: number, dy: number, other: number) {
    const p = this.sprites.get(id), q = this.sprites.get(other); play('no');
    if (!p) return Promise.resolve();
    const x = Math.round(p.x), y = Math.round(p.y), far = q ? 0.55 : 0.16;
    return this.tween(230, t => { const k = Math.sin(t * Math.PI) * far; p.x = x + dx * k; p.y = y + dy * k; if (q) { q.x = x + dx - dx * k; q.y = y + dy - dy * k; } });
  }
  settle(id: number) { const p = this.sprites.get(id); if (p) { const x = p.x, y = p.y; void this.tween(80, t => { p.x = x + (Math.round(x) - x) * t; p.y = y + (Math.round(y) - y) * t; }); } }

  private async clear(step: Extract<Step, { t: 'clear' }>) {
    let end = 0, sum = { x: 0, y: 0 };
    this.speed = Math.max(this.speed, Math.min(1.2, 1 + 0.04 * (step.chain - 1))); // long chains hurry along, a little
    if (step.gone.some(g => !g.at)) play('pop', step.chain * 2 - 2);
    const act = this.act;
    for (const b of step.beams) void this.after(b.at * POP, () => {
      if (act !== this.act) return;
      const life = b.t === 'wild' ? 0.55 : b.t === 'big' ? 0.45 : 0.34, c = this.center(b.i);
      this.flashes.push({ t: b.t, i: b.i, to: b.to, age: 0, life }); this.shake = Math.min(9, this.shake + (b.t === 'big' ? 8 : b.t === 'puff' ? 5 : 2.5));
      play(b.t === 'wild' ? 'wild' : b.t === 'row' || b.t === 'col' ? 'row' : 'puff');
      if (b.t !== 'wild') this.burst(c.x, c.y, '#ffffff', b.t === 'big' ? 26 : 12, 1.5);
    });
    for (const g of step.gone) {
      const q = this.sprites.get(g.p.id), c = this.center(g.i), late = g.at * POP; sum.x += c.x; sum.y += c.y; end = Math.max(end, late + 175);
      if (g.p.k >= 0) this.fly(`p${g.p.k}`, g.i, { t: 'pick', k: g.p.k }, late + 70);
      if (!q) continue;
      const color = g.p.k >= 0 ? this.theme.pieces[g.p.k].color : '#ffffff';
      void this.after(late, () => {
        if (g.into !== undefined) { // flow together into the new special piece
          const x = q.x, y = q.y, x1 = g.into % this.w, y1 = Math.floor(g.into / this.w);
          void this.tween(150, t => { q.x = x + (x1 - x) * t * t; q.y = y + (y1 - y) * t * t; q.sx = q.sy = 1 - t * 0.35; q.flash = t; }).then(() => this.sprites.delete(q.id));
        } else {
          let popped = false;
          void this.tween(175, t => { q.sx = q.sy = t < 0.4 ? 1 + t * 0.6 : 1.24 * (1 - (t - 0.4) / 0.6); q.flash = Math.min(1, t * 1.6); if (t > 0.4 && !popped) { popped = true; this.burst(c.x, c.y, color, 7); } }).then(() => this.sprites.delete(q.id));
        }
      });
    }
    for (const v of step.covers) { end = Math.max(end, v.at * POP + 120); void this.after(v.at * POP + 70, () => { this.cover[v.i] = v.left; const c = this.center(v.i); this.burst(c.x, c.y, v.left ? '#ffffff' : '#fff6d8', 5, 0.7); play('wipe'); }); this.fly('c1', v.i, { t: 'cover' }, v.at * POP + 70); }
    for (const v of step.blocks) { end = Math.max(end, v.at * POP + 150); void this.after(v.at * POP + 40, () => { this.block[v.i] = v.left; const c = this.center(v.i); this.burst(c.x, c.y, '#b98d63', v.left ? 7 : 16); this.shake = Math.min(6, this.shake + 1.5); play('break'); }); if (!v.left) this.fly('b1', v.i, { t: 'block' }, v.at * POP + 60); }
    for (const v of step.locks) { end = Math.max(end, v.at * POP + 120); void this.after(v.at * POP + 40, () => { this.lock[v.i] = 0; const c = this.center(v.i); this.burst(c.x, c.y, '#ffffff', 10); play('free'); }); }
    for (const v of step.marks) {
      end = Math.max(end, v.at * POP + 150);
      const had = v.t === 'crate' ? this.crate[v.i] : v.t === 'spot' ? this.spot[v.i] : 0, rang = v.t === 'bell' && v.left === 1;
      if (v.t === 'crate') this.fly(`o${had - 1}`, v.i, { t: 'order' }, v.at * POP + 60); else if (v.t === 'spot') this.fly(`y${had - 1}`, v.i, { t: 'spot' }, v.at * POP + 60);
      else if (v.t === 'guest') this.fly('guest', v.i, { t: 'guest' }, v.at * POP + 60); else if (rang) this.fly('q3', v.i, { t: 'ring' }, v.at * POP + 60);
      void this.after(v.at * POP + 40, () => {
        this[v.t][v.i] = v.left; const c = this.center(v.i);
        this.burst(c.x, c.y, v.t === 'crate' ? '#b98d63' : '#ffe89a', v.t === 'bell' && !rang ? 5 : 14);
        play(v.t === 'crate' ? 'break' : v.t === 'bell' ? rang ? 'item' : 'free' : 'gift'); if (v.t === 'crate') this.shake = Math.min(6, this.shake + 1.5);
      });
    }
    for (const m of step.made) void this.after(135, () => {
      const q = this.add(m.p, m.i % this.w, Math.floor(m.i / this.w)), c = this.center(m.i); q.top = 1; play('make'); this.burst(c.x, c.y, '#fff7c4', 10, 0.8);
      void this.tween(240, t => { q.sx = q.sy = t < 0.5 ? 0.6 + t * 1.5 : 1.35 - (t - 0.5) * 0.7; q.flash = 1 - t; }).then(() => { q.top = 0; });
    });
    if (step.made.length) { end = Math.max(end, 250); if (step.made.some(m => m.p.s === 'wild')) this.say(this.theme.words.wild + '!', undefined, undefined, 30); else this.fly('zip', step.made[0].i, { t: 'make' }, 200); }
    if (step.gone.length) { const n = step.gone.length, x = Math.max(50, Math.min(innerWidth - 50, sum.x / n)); this.say(`+${step.points}`, x, sum.y / n, Math.min(30, 17 + step.points / 90), 0.8); }
    if (step.chain >= 3 || step.gone.length >= 16) { const c = this.theme.words.cheers; this.say(c[Math.min(c.length - 1, Math.max(step.chain - 3, Math.floor(step.gone.length / 14) - 1, 0))], innerWidth / 2, this.top + this.cell * 1.4, 36); }
    this.onTally(step.tally);
    await this.after(end, () => {});
  }
  private async fall(moves: Extract<Step, { t: 'fall' }>['moves']) {
    const at = (ms: number) => ms / 210 + (ms / 235) ** 2; // squares fallen, speeding up like real falling: one takes 0.14 s, eight take 0.54 s
    let ticks = 0;
    for (const m of moves) {
      const path = m.path, start = path[0], end = path[path.length - 1]; ticks = Math.max(ticks, end[2]);
      const q = this.sprites.get(m.id) ?? this.add(m.p, start[0], start[1]);
      if (start[1] < 0 || !this.floor[start[1] * this.w + start[0]]) q.a = start[2] < 0 ? 1 : 0;
      q.x = start[0]; q.y = start[1]; q.p = m.p;
    }
    let full = 0; while (at(full) < ticks) full += 4;
    const landed = new Set<number>();
    await this.tween(full, t => {
      const now = at(t * full);
      for (const m of moves) {
        const q = this.sprites.get(m.id); if (!q || landed.has(m.id)) continue;
        const path = m.path, end = path[path.length - 1];
        if (now >= end[2]) {
          landed.add(m.id); q.x = end[0]; q.y = end[1]; q.a = 1;
          if (!calm.matches) void this.tween(170, e => { const k = Math.sin(e * Math.PI) * (1 - e * 0.5) * 0.17; q.sy = 1 - k; q.sx = 1 + k; });
          continue;
        }
        let n = 1; while (n < path.length - 1 && path[n][2] < now) n++;
        const a = path[n - 1], b = path[n], e = Math.max(0, Math.min(1, (now - a[2]) / (b[2] - a[2] || 1)));
        q.x = a[0] + (b[0] - a[0]) * e; q.y = a[1] + (b[1] - a[1]) * e;
        q.a = now < path[0][2] ? 0 : n > 1 ? 1 : this.floor[a[1] * this.w + a[0]] && a[1] >= 0 ? 1 : e;
      }
    });
    await this.after(90, () => {}); // a moment to see what landed
  }
  // ---- drawing ----
  private draw(time: number) {
    const g = this.canvas.getContext('2d')!, d = this.dpr, cell = this.cell;
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight);
    if (!calm.matches) for (let n = 0; n < this.theme.drift.count; n++) this.theme.drift.draw(g, time, n + 1, innerWidth, innerHeight);
    if (this.board) {
      g.save();
      if (this.shake && !calm.matches) g.translate(Math.sin(time * 71) * this.shake * 0.5, Math.cos(time * 83) * this.shake * 0.5);
      const pad = 26;
      if (!this.plate) { this.plate = document.createElement('canvas'); this.plate.width = Math.ceil((cell * this.w + pad * 2) * d); this.plate.height = Math.ceil((cell * this.h + pad * 2) * d); const p = this.plate.getContext('2d')!; p.scale(d, d); p.translate(pad, pad); tray(p, this.theme, this.floor, this.w, cell); }
      g.drawImage(this.plate, this.left - pad, this.top - pad, this.plate.width / d, this.plate.height / d);
      const put = (key: string, x: number, y: number, sx = 1, sy = 1, turn = 0, a = 1) => {
        const size = cell * UNITS / 100; g.save(); g.globalAlpha = Math.max(0, Math.min(1, a)); g.translate(this.left + (x + 0.5) * cell, this.top + (y + 0.5) * cell + (sy > 0.7 ? (1 - sy) * cell * 0.42 : 0));
        if (turn) g.rotate(turn); g.scale(sx, sy); g.drawImage(this.art.get(key), -size / 2, -size / 2, size, size); g.restore();
      };
      this.cover.forEach((n, i) => { if (n) put('c' + n, i % this.w, Math.floor(i / this.w)); });
      this.spot.forEach((n, i) => { if (n) put('u' + (n - 1), i % this.w, Math.floor(i / this.w)); });
      this.rails(g, calm.matches ? 0 : time);
      const chosen = this.sprites.get(this.selected);
      if (chosen) { const s = 1 + Math.sin(time * 6) * 0.03; g.save(); g.translate(this.left + (chosen.x + 0.5) * cell, this.top + (chosen.y + 0.5) * cell); g.scale(s, s); g.fillStyle = 'rgba(255,255,255,.75)'; g.strokeStyle = this.theme.css.accent; g.lineWidth = 3; g.beginPath(); g.roundRect(-cell / 2 + 1, -cell / 2 + 1, cell - 2, cell - 2, 11); g.fill(); g.stroke(); g.restore(); }
      let ax = 0, ay = 0, wave = 0;
      if (this.hint) { const t = (time - this.hint.since) % 1.5; wave = t < 0.75 ? Math.sin(t / 0.75 * Math.PI) : 0; ax = this.hint.b % this.w - this.hint.a % this.w; ay = Math.floor(this.hint.b / this.w) - Math.floor(this.hint.a / this.w); }
      const list = [...this.sprites.values()].sort((p, q) => p.top - q.top || p.y - q.y);
      for (const q of list) {
        let x = q.x, y = q.y, sx = q.sx, sy = q.sy, turn = q.turn;
        if (this.held?.id === q.id) { x += this.held.dx; y += this.held.dy; sx *= 1.08; sy *= 1.08; }
        if (this.hint && wave) { const i = Math.round(q.y) * this.w + Math.round(q.x); if (i === this.hint.a) { x += ax * wave * 0.24; y += ay * wave * 0.24; } else if (i === this.hint.b) { x -= ax * wave * 0.24; y -= ay * wave * 0.24; } }
        if (q.p.s && !calm.matches) { const k = 1 + Math.sin(time * 4 + q.id) * 0.025; sx *= k; sy *= k; if (q.p.s === 'wild') turn += Math.sin(time * 1.5 + q.id) * 0.12; }
        if (q.p.item && !calm.matches) turn += Math.sin(time * 2 + q.id) * 0.05;
        if (sx <= 0 || sy <= 0 || q.a <= 0) continue;
        put(pictureOf(q.p), x, y, sx, sy, turn, q.a);
        if (q.flash > 0) { g.save(); g.globalCompositeOperation = 'lighter'; put(pictureOf(q.p), x, y, sx, sy, turn, q.flash * 0.6); g.restore(); }
      }
      this.lock.forEach((n, i) => { if (n) put('lock', i % this.w, Math.floor(i / this.w)); });
      this.block.forEach((n, i) => { if (n) put('b' + n, i % this.w, Math.floor(i / this.w)); });
      this.crate.forEach((n, i) => { if (n) put('o' + (n - 1), i % this.w, Math.floor(i / this.w)); });
      this.bell.forEach((n, i) => { if (n) put('q' + n, i % this.w, Math.floor(i / this.w)); });
      // Small things in the corners, so the piece underneath still reads: what a square wants top left, a visitor bottom right.
      this.spot.forEach((n, i) => { if (n) put('y' + (n - 1), i % this.w - 0.29, Math.floor(i / this.w) - 0.29, 0.4, 0.4); });
      this.guest.forEach((n, i) => {
        if (!n) return; const h = this.hops.get(i), e = h ? soft(h.t) : 1, fx = h ? h.from % this.w : i % this.w, fy = h ? Math.floor(h.from / this.w) : Math.floor(i / this.w);
        const x = fx + (i % this.w - fx) * e + 0.2, y = fy + (Math.floor(i / this.w) - fy) * e + 0.2 - Math.sin(e * Math.PI) * 0.4;
        put('guest', x, y, 0.56, 0.56, calm.matches ? 0 : Math.sin(time * 3 + i) * 0.1);
      });
      if (this.armed) { g.save(); g.strokeStyle = this.theme.css.accent; g.lineWidth = 4; g.setLineDash([10, 8]); g.lineDashOffset = -time * 30; g.beginPath(); g.roundRect(this.left - 5, this.top - 5, cell * this.w + 10, cell * this.h + 10, 14); g.stroke(); g.restore(); }
      for (const f of this.flashes) this.beam(g, f);
      if (this.hint?.hand) this.finger(g, this.center(this.hint.a), this.center(this.hint.b), (time - this.hint.since) % 1.5);
      g.restore();
    }
    for (const b of this.bits) { const q = 1 - b.age / b.life; g.globalAlpha = Math.min(1, q * 1.8); g.fillStyle = b.color; g.beginPath(); g.arc(b.x, b.y, b.r * (0.4 + q * 0.6), 0, 7); g.fill(); }
    g.globalAlpha = 1;
    for (const f of this.flyers) { const t = f.age / f.life, e = t * t, x = f.x + (f.x1 - f.x) * e + Math.sin(t * Math.PI) * f.bend, y = f.y + (f.y1 - f.y) * e, s = cell * (1.05 - t * 0.45); g.drawImage(this.art.get(f.key), x - s / 2, y - s / 2, s, s); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    for (const w of this.words) {
      const t = w.age / w.life, s = t < 0.15 ? 0.5 + t / 0.15 * 0.6 : t < 0.25 ? 1.1 - (t - 0.15) : 1; let size = w.size;
      g.save(); g.font = `800 ${size}px ui-rounded, "SF Pro Rounded", "Nunito", system-ui, sans-serif`;
      const wide = g.measureText(w.text).width; if (wide > innerWidth - 32) { size *= (innerWidth - 32) / wide; g.font = `800 ${size}px ui-rounded, "SF Pro Rounded", "Nunito", system-ui, sans-serif`; }
      g.globalAlpha = t > 0.7 ? (1 - t) / 0.3 : 1; g.translate(w.x, w.y - t * 26); g.scale(s, s);
      g.strokeStyle = '#ffffff'; g.lineWidth = size * 0.26; g.strokeText(w.text, 0, 0); g.fillStyle = this.theme.id === 'garden' ? '#5b3fb0' : this.theme.css.accent; g.fillText(w.text, 0, 0); g.restore();
    }
  }
  /** A moving shelf: a rail above and below its row, with arrows creeping the way it goes. Over any cover, under the pieces. */
  private rails(g: CanvasRenderingContext2D, time: number) {
    const cell = this.cell, high = cell * 0.15, step = cell / 2;
    this.belt.forEach((way, y) => {
      if (!way) return;
      for (let x = 0; x < this.w; x++) {
        if (!this.floor[y * this.w + x]) continue;
        for (const top of [this.top + y * cell, this.top + (y + 1) * cell - high]) {
          const left = this.left + x * cell;
          g.save(); g.beginPath(); g.rect(left, top, cell + 0.5, high); g.clip(); g.fillStyle = this.theme.css.accent; g.fill();
          g.strokeStyle = '#fffdf6'; g.lineWidth = Math.max(1.5, cell * 0.045); g.lineJoin = 'round'; g.beginPath();
          for (let n = -1; n < 3; n++) { const at = left + n * step + (((time * way * 0.4) % 1 + 1) % 1) * step, tip = at + way * high * 0.35; g.moveTo(at - way * high * 0.2, top + 1); g.lineTo(tip, top + high / 2); g.lineTo(at - way * high * 0.2, top + high - 1); }
          g.stroke(); g.restore();
        }
      }
    });
  }
  private beam(g: CanvasRenderingContext2D, f: Flash) {
    const t = f.age / f.life, c = this.center(f.i), cell = this.cell;
    g.save(); g.globalAlpha = 1 - t * t;
    if (f.t === 'row' || f.t === 'col') {
      const reach = cell * 9 * Math.min(1, t * 2.4), thick = cell * 0.62 * (1 - t);
      g.beginPath(); // stay inside the board
      g.rect(this.left - 6, this.top - 6, cell * this.w + 12, cell * this.h + 12); g.clip();
      g.translate(c.x, c.y); if (f.t === 'col') g.rotate(Math.PI / 2);
      const p = g.createLinearGradient(-reach, 0, reach, 0); p.addColorStop(0, 'rgba(255,255,255,0)'); p.addColorStop(0.3, '#fff'); p.addColorStop(0.7, '#fff'); p.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = this.theme.css.accent; g.globalAlpha *= 0.5; g.beginPath(); g.roundRect(-reach, -thick * 0.75, reach * 2, thick * 1.5, thick); g.fill(); g.globalAlpha *= 2; g.fillStyle = p; g.beginPath(); g.roundRect(-reach, -thick / 2, reach * 2, thick, thick / 2); g.fill();
    } else if (f.t === 'wild') {
      g.lineCap = 'round'; g.lineWidth = 4 * (1 - t) + 1;
      (f.to ?? []).forEach((i, n) => { const q = Math.min(1, t * 2.6), e = this.center(i); g.strokeStyle = this.theme.pieces[n % 6].color; const bend = (chance(n + f.i) - 0.5) * 90; g.beginPath(); g.moveTo(c.x, c.y); g.quadraticCurveTo((c.x + e.x) / 2 + bend, (c.y + e.y) / 2 - bend, c.x + (e.x - c.x) * q, c.y + (e.y - c.y) * q); g.stroke(); });
    } else {
      const r = cell * (f.t === 'big' ? 4 : 2.6) * (1 - (1 - t) ** 3);
      const p = g.createRadialGradient(c.x, c.y, r * 0.3, c.x, c.y, r); p.addColorStop(0, 'rgba(255,255,255,.1)'); p.addColorStop(0.75, 'rgba(255,255,255,.75)'); p.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = p; g.beginPath(); g.arc(c.x, c.y, r, 0, 7); g.fill(); g.strokeStyle = this.theme.css.accent; g.lineWidth = 5 * (1 - t); g.beginPath(); g.arc(c.x, c.y, r * 0.92, 0, 7); g.stroke();
    }
    g.restore();
  }
  private finger(g: CanvasRenderingContext2D, a: { x: number; y: number }, b: { x: number; y: number }, t: number) { // shows the swipe
    const q = soft(Math.min(1, t / 0.7)), s = this.cell / 44; g.save(); g.globalAlpha = t > 1 ? Math.max(0, 1 - (t - 1) / 0.3) : 1;
    g.translate(a.x + (b.x - a.x) * q + 5 * s, a.y + (b.y - a.y) * q + 9 * s); g.rotate(-0.3); g.scale(s, s);
    g.fillStyle = '#fff'; g.strokeStyle = '#3a2a3a'; g.lineWidth = 2.5; g.lineJoin = 'round';
    const p = new Path2D('M-5 0 C-5 -7 5 -7 5 0 V15 C7 12 13 13 13 17 C16 15 21 17 21 21 C24 20 28 22 28 26 V34 C28 45 21 50 11 50 C1 50 -4 45 -8 38 L-15 27 C-18 22 -11 18 -7 22 L-5 25Z'); g.fill(p); g.stroke(p); g.restore();
  }
}
