// The whole game as numbers on a flat road. No drawing, no page, no clock: call step() 60 times a second.
// x runs across the road (-5 to 5), z is how far ahead of the squad something is.
import { BOSSES, ENEMIES, GUARD, LEVEL_BOOST, MAX_SQUAD, POWERS, ROAD, SIGHT, SPEED, STEP, WEAPONS, noPerks } from './data.ts';
import type { Attack, BossId, EnemyId, Perks, PowerId, Upgrades, WeaponId } from './data.ts';
import { rng } from './rng.ts';
import type { Rng } from './rng.ts';

export type GateOp = 'add' | 'mul' | 'div' | 'rate' | 'dmg' | 'spread' | 'star';
/** `cap` is how far shooting can raise the number; without it the gate ignores bullets. `sink` is what it loses each second as it
    comes closer (never below 1), `also` is the price, `slide` is how far it drifts to each side, and `wrap` is how many shots it takes to
    see what is inside. */
export type Gate = { op: GateOp; v: number; cap?: number; sink?: number; also?: { op: GateOp; v: number }; slide?: number; wrap?: number };
/** A gate standing on the road: `x` is its middle and `half` is half its width, posts included. */
export type Placed = Gate & { x: number; half: number };
export type Reward = { kind: 'weapon'; w: WeaponId } | { kind: 'squad'; v: number } | { kind: 'coins'; v: number } | { kind: 'boom' };
export type Item =
  | { at: number; is: 'gates'; gates: Placed[] }
  | { at: number; is: 'power'; x: number; power: PowerId }
  | { at: number; is: 'foe'; kind: EnemyId; x: number; hp: number }
  | { at: number; is: 'crate'; x: number; hp: number; reward: Reward }
  | { at: number; is: 'spill'; x: number; half: number; len: number }
  | { at: number; is: 'boss'; id: BossId; hp: number };
/** A stage is a list of things on the road, nearest first. Endless asks `more` for the next stretch. */
export type Course = { items: Item[]; length: number; coins: number; start?: number; from?: number; ahead?: number; more?: (from: number, r: Rng) => Item[] };

export type Foe = { kind: EnemyId; x: number; z: number; vx: number; vz: number; hp: number; max: number; armour: number; r: number; seed: number; flash: number; kick: number; t: number; next: number };
export type Bullet = { x: number; z: number; vx: number; vz: number; dmg: number; pierce: number; left: number; splash: number; push: number; w: WeaponId; last: number };
export type Crate = { x: number; z: number; hp: number; max: number; reward: Reward; flash: number; half: number };
export type Standing = Placed & { home: number; flash: number };
export type GateRow = { z: number; gates: Standing[]; used: number; taken: number };
/** Drawing pins across part of the road: they cost soldiers for as long as the squad stands on them. */
export type Spill = { x: number; z: number; half: number; len: number };
export type Token = { x: number; z: number; power: PowerId };
export type Ball = { x: number; z: number; vx: number; vz: number; r: number; hp: number; flash: number; bounce?: boolean };
/** Marked ground: it shows, and can be seen by players, once `t` seconds left is no more than `warn`. */
export type Strip = { x: number; w: number; t: number; warn: number };
export type Boss = { id: BossId; x: number; z: number; vx: number; vz: number; hp: number; max: number; t: number; wait: number; move: number; flash: number; angry: boolean; attack: number; guard: number };

/** Things worth showing or hearing. The drawing code empties the list each frame. */
export type Happening =
  | { e: 'shot' } | { e: 'hit'; x: number; z: number; big: boolean } | { e: 'pop'; x: number; z: number; kind: EnemyId }
  | { e: 'shell'; x: number; z: number } | { e: 'lose'; n: number; x: number; z: number } | { e: 'gate'; good: boolean; gate: Gate; gain: number; x: number }
  | { e: 'power'; power: PowerId } | { e: 'faded'; power: PowerId } | { e: 'saved'; x: number; z: number } | { e: 'coin'; x: number; z: number }
  | { e: 'tick'; x: number; z: number } | { e: 'break'; x: number; z: number; reward: Reward } | { e: 'bump'; x: number; z: number }
  | { e: 'blast'; x: number; z: number; r: number } | { e: 'weapon'; w: WeaponId; level: number } | { e: 'warn' } | { e: 'slam'; x: number; w: number }
  | { e: 'open'; x: number; z: number; good: boolean } | { e: 'lid'; x: number; z: number } | { e: 'loot'; x: number; z: number; n: number } | { e: 'wind'; n: number } | { e: 'redraw' } | { e: 'honk'; x: number } | { e: 'bounty'; n: number } | { e: 'guard' }
  | { e: 'boss'; id: BossId } | { e: 'bossdown'; x: number; z: number } | { e: 'win' } | { e: 'over' };

/** A list that reuses its objects, so a busy fight makes no rubbish for the browser to clear up. */
export class Pool<T> {
  items: T[] = [];
  n = 0;
  make: () => T;
  max: number;
  constructor(make: () => T, max: number) { this.make = make; this.max = max; }
  add(): T | null {
    if (this.n >= this.max) return null;
    if (this.n === this.items.length) this.items.push(this.make());
    return this.items[this.n++]!;
  }
  drop(i: number) { const last = --this.n, gone = this.items[i]!; this.items[i] = this.items[last]!; this.items[last] = gone; }
}

export const squadRadius = (n: number) => Math.min(1.8, 0.3 + 0.145 * Math.sqrt(n));
/** Is this gate good news? Used for its colour and sound. */
export const isGood = (g: Gate) => g.op === 'spread' || g.op === 'star' || (g.op === 'mul' ? g.v >= 1 : g.op === 'div' ? false : g.v >= 0);
/** The one rule for gates: the middle of the squad, under its number, has to pass between the posts. */
export const throughGate = (row: { gates: Placed[] }, x: number) => row.gates.findIndex(g => Math.abs(x - g.x) < g.half);
/** Coins for reaching `d` metres on the endless road: more for each metre the further you get. */
export const roadCoins = (d: number) => d / 9 + (d / 100) ** 2;
const LOOT = 6, HURRY = 34; // with nothing closer than this, the road speeds up
const BINS = SIGHT + 12;

export class Sim {
  r: Rng;
  course: Course;
  up: Upgrades;
  time = 0; dist = 0;
  x = 0; target = 0;
  squad: number; peak: number;
  lost = 0; kills = 0; found = 0; // coins from crates
  rateMul = 1; dmgMul = 1; spread = 0;
  weapon: WeaponId = 'pea'; level = 0;
  state: 'run' | 'won' | 'lost' = 'run';
  foes = new Pool<Foe>(() => ({ kind: 'walker', x: 0, z: 0, vx: 0, vz: 0, hp: 0, max: 1, armour: 0, r: 0, seed: 0, flash: 0, kick: 0, t: 0, next: -1 }), 480);
  bullets = new Pool<Bullet>(() => ({ x: 0, z: 0, vx: 0, vz: 0, dmg: 0, pierce: 0, left: 0, splash: 0, push: 0, w: 'pea', last: 0 }), 520);
  balls = new Pool<Ball>(() => ({ x: 0, z: 0, vx: 0, vz: 0, r: 0.5, hp: 1, flash: 0 }), 40);
  crates: Crate[] = [];
  gates: GateRow[] = [];
  tokens: Token[] = [];
  spills: Spill[] = [];
  perks: Perks;
  stamps: number; second: number; // gate stamps and second winds left
  goose = { x: 0, load: 0, honk: 0 };
  red = 0; gatesUsed = 0; bosses = 0; boom = 0; crates0 = 0; // what the special achievements look at: bad gates, gates, bosses, the best single bang
  private pins = 0;
  power: Record<PowerId, number> = { double: 0, shield: 0, freeze: 0, coins: 0 }; // seconds left
  pace = 1;  // how many times faster than normal the road moves
  roll = SPEED * STEP; // how far the road moved in the last step
  private clear = 0; private rush = 0;
  strips: Strip[] = [];
  boss: Boss | null = null;
  news: Happening[] = [];
  private next = 0;
  private load = 0; private shots = 0;
  private calm = 0; // a short time after a slam during which another cannot hurt
  private bins = new Int32Array(BINS).fill(-1);

  constructor(course: Course, up: Upgrades, seed: number, perks: Perks = noPerks()) {
    this.course = course; this.up = up; this.r = rng(seed); this.perks = perks; this.stamps = perks.redraw; this.second = perks.wind ? 1 : 0; this.dist = course.from ?? 0;
    if (course.ahead) { this.level = course.ahead > 2 ? 1 : 0; this.weapon = (['rattle', 'fan', 'rocket', 'pencil'] as const)[Math.floor(this.r() * 4)]!; }
    this.squad = this.peak = (course.start ?? 1) + up.start;
    this.dmgMul = 1 + up.damage * 0.08;
    this.rateMul = 1 + up.rate * 0.06 + (course.ahead ?? 0) * 0.06;
  }
  get progress() { return Math.min(1, this.dist / this.course.length); }
  get fireRate() { return WEAPONS[this.weapon].rate * this.rateMul * (this.power.double > 0 ? 2 : 1) * (this.standing ? 1 + this.perks.stand : 1); }
  /** The last few of a once bigger squad, with the perk for it. */
  get standing() { return this.perks.stand > 0 && this.peak > 12 && this.squad <= this.peak * 0.25; }
  /** How far to each side the middle of the squad can go. */
  get limit() { return ROAD - Math.min(1.1, squadRadius(this.squad) * 0.6); }
  get strength() { const w = WEAPONS[this.weapon]; return this.squad * w.dmg * LEVEL_BOOST[this.level]! * this.dmgMul * w.shots * this.fireRate; }
  /** Coins this run has earned so far. Losing still pays for the distance covered. */
  get coins() {
    const c = this.course.coins;
    return Math.round((this.course.more ? roadCoins(this.dist) - roadCoins(this.course.from ?? 0) : this.state === 'won' ? c : c * 0.5 * this.progress) + this.found);
  }

  step() {
    if (this.state !== 'run') return;
    this.time += STEP;
    // The road stops while a boss is up, so the fight stays in view.
    this.hurry();
    this.dist += this.roll;
    const dx = clamp(this.target, -this.limit, this.limit) - this.x;
    this.x += clamp(dx, -1.5, 1.5); // 90 units a second: under a finger this is immediate
    for (const id of Object.keys(this.power) as PowerId[]) if (this.power[id] > 0 && (this.power[id] -= STEP) <= 0) { this.power[id] = 0; this.news.push({ e: 'faded', power: id }); }
    this.spawn();
    this.shoot();
    this.moveFoes();
    this.moveThings();
    this.moveBullets();
    if (this.boss) this.moveBoss(this.boss);
    this.moveStrips();
    if (this.perks.goose) this.moveGoose();
    if (this.squad <= 0 && this.second) this.wind();
    if (this.squad <= 0) { this.squad = 0; this.state = 'lost'; this.news.push({ e: 'over' }); return; }
    // Once nothing on the road can hurt or help, the run is won. No walk to an empty finish.
    if (this.course.more) return;
    this.clear = this.next >= this.course.items.length && !this.boss && !this.foes.n && !this.balls.n && this.ahead() === Infinity ? this.clear + STEP : 0;
    if (this.clear > 0.35) { this.dist = this.course.length; this.state = 'won'; this.news.push({ e: 'win' }); }
  }
  /** Distance to the nearest thing that still matters, or Infinity. */
  private ahead() {
    let z = Infinity;
    for (let i = 0; i < this.foes.n; i++) z = Math.min(z, this.foes.items[i]!.z);
    for (const g of this.gates) if (!g.used) z = Math.min(z, g.z);
    for (const c of this.crates) if (c.z > -1.5) z = Math.min(z, c.z);
    for (const t of this.tokens) if (t.z > -1.5) z = Math.min(z, t.z);
    for (const p of this.spills) if (p.z + p.len > -1) z = Math.min(z, p.z);
    return z;
  }
  /** Empty road goes by up to three and a half times faster, easing in and out. */
  private hurry() {
    const want = this.time > 1.5 && this.ahead() > HURRY ? 3.5 : 1;
    this.pace = this.boss ? 1 : this.pace + clamp(want - this.pace, -STEP * 7, STEP * 4);
    this.roll = this.boss ? 0 : SPEED * STEP * this.pace;
  }

  private spawn() {
    const { items } = this.course;
    if (this.course.more && this.next > 200) { items.splice(0, this.next); this.next = 0; }
    if (this.course.more && (!items.length || items[items.length - 1]!.at < this.dist + SIGHT + 40)) items.push(...this.course.more(items.length ? items[items.length - 1]!.at : this.course.from ?? 0, this.r));
    while (this.next < items.length && items[this.next]!.at <= this.dist + SIGHT) {
      const it = items[this.next]!, z = it.at - this.dist;
      // A boss waits until the road is clear.
      if (it.is === 'boss' && (z > 30 || this.foes.n || this.crates.some(c => c.z > -1) || this.tokens.some(t => t.z > -1) || this.spills.some(p => p.z + p.len > -1) || this.gates.some(g => !g.used))) break;
      this.next++;
      if (it.is === 'gates') this.gates.push({ z, gates: it.gates.map(g => ({ ...g, home: g.x, flash: 0 })), used: 0, taken: -1 });
      else if (it.is === 'spill') this.spills.push({ x: it.x, z, half: it.half, len: it.len });
      else if (it.is === 'power') this.tokens.push({ x: it.x, z, power: it.power });
      else if (it.is === 'crate') this.crates.push({ x: it.x, z, hp: it.hp, max: it.hp, reward: it.reward, flash: 0, half: 1.15 });
      else if (it.is === 'foe') this.addFoe(it.kind, it.x, z, it.hp);
      else { this.boss = { id: it.id, x: 0, z: 34, vx: 0, vz: 0, hp: it.hp, max: it.hp, t: 0, wait: 2.2, move: 0, flash: 0, angry: false, attack: 0, guard: 0 }; this.news.push({ e: 'boss', id: it.id }); }
    }
  }
  addFoe(kind: EnemyId, x: number, z: number, hp: number) {
    const f = this.foes.add(), k = ENEMIES[kind];
    if (!f) return;
    f.kind = kind; f.x = clamp(x, -ROAD + 0.3, ROAD - 0.3); f.z = z; f.vx = f.vz = 0; f.hp = f.max = k.hp * hp; f.armour = k.armour * hp; f.r = k.r;
    f.seed = this.r(); f.flash = f.kick = 0; f.t = f.seed * 6;
  }

  private shoot() {
    const w = WEAPONS[this.weapon];
    // Everyone fires in turn, so a crowd makes a steady stream. Past 13 soldiers each bullet carries the damage of several.
    const n = this.squad, columns = Math.min(n, 13), wide = squadRadius(n) * 0.85, dmg = (n / columns) * w.dmg * LEVEL_BOOST[this.level]! * this.dmgMul;
    this.load += STEP * this.fireRate * columns;
    while (this.load >= 1) {
      this.load -= 1;
      const i = this.shots++, x = this.x + (columns === 1 ? 0 : ((i * 0.618034) % 1 * 2 - 1) * wide), z = 0.5 + ((i * 0.7548777) % 1) * 0.8;
      for (let s = 0; s < w.shots; s++) this.addBullet(x, z, (s - (w.shots - 1) / 2) * w.angle, dmg, 0.6 / columns);
      if (this.spread && i % 2 === 0) for (let s = 1; s <= this.spread; s++) { this.addBullet(x, z, 0.1 * s, dmg * 0.5, 0); this.addBullet(x, z, -0.1 * s, dmg * 0.5, 0); }
      this.news.push({ e: 'shot' });
    }
  }
  private addBullet(x: number, z: number, angle: number, dmg: number, push: number, kind = this.weapon) {
    const b = this.bullets.add(), w = WEAPONS[kind];
    if (!b) return;
    b.x = x; b.z = z; b.vx = Math.sin(angle) * w.speed * STEP; b.vz = Math.cos(angle) * w.speed * STEP; b.dmg = dmg; b.pierce = w.pierce; b.left = w.range; b.splash = w.splash; b.push = push; b.w = kind; b.last = -1;
  }

  private moveFoes() {
    const road = this.roll / STEP, cold = this.power.freeze > 0 ? 0 : 1, near = squadRadius(this.squad);
    this.bins.fill(-1);
    for (let i = this.foes.n - 1; i >= 0; i--) {
      const f = this.foes.items[i]!, k = ENEMIES[f.kind];
      f.t += STEP * cold; f.flash = Math.max(0, f.flash - STEP * 7);
      let speed = k.speed * cold;
      if (f.kind === 'thief') { // keeps its distance for a while, dodging about, then makes off with the coins
        if (f.t > 100) speed = -road - 9; else if (f.z < 20) { speed = -road; if (f.t < 50) f.t = 50 + f.seed; else if (f.t > 56) f.t = 101; }
        if (f.z > SIGHT) { this.foes.drop(i); continue; }
      }
      if (f.kind === 'roller' && f.z > 9 && cold) { const more = f.max * 0.13 * STEP; f.hp = Math.min(f.max * 2, f.hp + more); f.r = k.r * (0.75 + 0.35 * f.hp / f.max); }
      if (f.kind === 'tinker' && f.t > 1.3 && f.z < 42 && cold) this.lid(f);
      if (this.boss && f.kind === 'jack') speed = 1.5;
      f.vz = -(road + speed) * STEP + f.kick * STEP; f.kick *= 0.88;
      f.vx = 0;
      if (f.kind === 'thief') f.vx = Math.sin(f.t * 1.7) * 2.6 * STEP * cold;
      if (k.zig) f.vx = Math.cos(f.t * 2.6) * 3.4 * STEP * cold;
      // Once close they come for you: letting a horde past is not an option.
      if (f.z < 11 && f.kind !== 'jack' && f.kind !== 'thief') {
        const to = this.x + (f.seed - 0.5) * near * 1.6 - f.x, pull = ((11 - f.z) / 11 * 9 + 3) * (cold || 0.35);
        f.vx = f.vx * 0.4 + clamp(to, -pull * STEP, pull * STEP);
      }
      if (f.kind === 'jack' && f.t > 2.2 && f.z < 44 && f.z > 9) {
        f.t = 0;
        const b = this.balls.add();
        if (b) { b.x = f.x; b.z = f.z - 0.8; b.vz = -(road + 6) * STEP; b.vx = clamp((this.x - f.x) / (f.z / (road + 6)), -3, 3) * STEP; b.r = 0.45; b.hp = f.max * 0.3; b.flash = 0; b.bounce = false; }
      }
      f.x = clamp(f.x + f.vx, -ROAD + f.r * 0.6, ROAD - f.r * 0.6); f.z += f.vz;
      const dx = f.x - this.x, reach = near + f.r * 0.8;
      if (f.z < reach && f.z > -reach && dx * dx + f.z * f.z < reach * reach) {
        this.contact(Math.max(1, Math.round(k.bite * clamp(f.hp / f.max, 0.12, 2))), f.x, f.z);
        this.news.push({ e: 'pop', x: f.x, z: f.z, kind: f.kind });
        this.foes.drop(i); continue;
      }
      if (f.z < -4) this.foes.drop(i);
    }
    // Sorted into one-unit slices so each bullet looks at only a few of them.
    for (let i = 0; i < this.foes.n; i++) { const f = this.foes.items[i]!, b = clamp(f.z | 0, 0, BINS - 1); f.next = this.bins[b]!; this.bins[b] = i; }
  }

  /** A tinker gives a lid to the nearest toy without one. */
  private lid(from: Foe) {
    let best: Foe | null = null, near = 36;
    for (let i = 0; i < this.foes.n; i++) { const f = this.foes.items[i]!, d = (f.x - from.x) ** 2 + (f.z - from.z) ** 2; if (d < near && f.armour <= 0 && f.hp > 0 && (f.kind === 'walker' || f.kind === 'runner' || f.kind === 'zig')) { best = f; near = d; } }
    if (!best) return;
    from.t = 0; best.armour = best.max * 1.6; best.flash = 0.8; this.news.push({ e: 'lid', x: best.x, z: best.z });
  }

  private moveThings() {
    const roll = this.roll, near = squadRadius(this.squad);
    let on = false;
    for (let i = this.spills.length - 1; i >= 0; i--) {
      const p = this.spills[i]!; p.z -= roll;
      if (p.z < 0.3 && p.z + p.len > -0.3 && Math.abs(p.x - this.x) < p.half + near * 0.5) on = true;
      if (p.z + p.len < -8) this.spills.splice(i, 1);
    }
    this.pins = on ? this.pins + STEP : 0.2; // the first step on them already hurts
    if (this.pins > 0.24) { this.pins = 0; this.contact(1 + Math.floor(this.squad * 0.035), this.x, 0.4); }
    for (let i = this.gates.length - 1; i >= 0; i--) {
      const g = this.gates[i]!;
      g.z -= roll;
      for (const k of g.gates) {
        k.flash = Math.max(0, k.flash - STEP * 8);
        if (g.used) continue;
        if (k.slide) k.x = k.home + k.slide * Math.sin(g.z * 0.16);
        if (k.sink && g.z < 40) k.v = Math.max(1, k.v - k.sink * STEP);
      }
      if (g.used) { g.used += STEP; if (g.z < -6) this.gates.splice(i, 1); } else if (g.z <= 0) {
        g.used = STEP; g.taken = throughGate(g, this.x);
        const gate = g.gates[g.taken];
        if (gate) this.apply(gate);
      }
    }
    for (let i = this.tokens.length - 1; i >= 0; i--) {
      const t = this.tokens[i]!;
      t.z -= roll;
      // Any soldier touching the bubble is enough.
      if (Math.hypot(t.x - this.x, t.z) < near + 0.55) { this.power[t.power] = this.seconds(t.power); if (t.power === 'coins') this.rush = 0; this.news.push({ e: 'power', power: t.power }); this.tokens.splice(i, 1); } else if (t.z < -6) this.tokens.splice(i, 1);
    }
    for (let i = this.crates.length - 1; i >= 0; i--) {
      const c = this.crates[i]!;
      c.z -= roll; c.flash = Math.max(0, c.flash - STEP * 8);
      if (c.z < 0.9 + near * 0.5 && c.z > -0.8 && Math.abs(c.x - this.x) < c.half + near * 0.6) {
        this.news.push({ e: 'bump', x: c.x, z: c.z });
        this.contact(2 + Math.floor(this.squad * 0.18), c.x, c.z);
        this.crates.splice(i, 1);
      } else if (c.z < -6) this.crates.splice(i, 1);
    }
    for (let i = this.balls.n - 1; i >= 0; i--) {
      const b = this.balls.items[i]!;
      b.x += b.vx; b.z += b.vz; b.flash = Math.max(0, b.flash - STEP * 7);
      if (b.bounce && Math.abs(b.x) > ROAD - b.r && b.x * b.vx > 0) b.vx = -b.vx;
      if (Math.hypot(b.x - this.x, b.z) < near * 0.9 + b.r) { this.contact(1 + Math.floor(this.squad * 0.07), b.x, b.z); this.news.push({ e: 'bump', x: b.x, z: b.z }); this.balls.drop(i); } else if (b.z < -5 || Math.abs(b.x) > ROAD + 1) this.balls.drop(i);
    }
  }

  /** How long a power lasts. */
  seconds(p: PowerId) { return POWERS[p].seconds * (1 + this.perks.bubbles * 0.4); }
  /** The row a stamp would change, if there is one far enough away to still aim for. */
  get stampable() { return this.stamps > 0 ? this.gates.find(g => !g.used && g.z > 8) : undefined; }
  /** Spends a stamp: the next gates become different ones, all of them good. */
  stamp() {
    const row = this.stampable; if (!row) return false;
    this.stamps--;
    const best = Math.max(8, Math.round(this.squad * 0.55), ...row.gates.map(g => (g.op === 'add' ? Math.abs(g.v) : 0)));
    const kinds: Gate[] = [{ op: 'mul', v: 2 }, { op: 'add', v: best }, { op: 'rate', v: 60 }, { op: 'dmg', v: 60 }, ...(this.level < LEVEL_BOOST.length - 1 ? [{ op: 'star', v: 1 } as Gate] : [])];
    row.gates = row.gates.map(({ x, home, half, slide }) => ({ ...kinds.splice(Math.floor(this.r() * kinds.length), 1)[0]!, x, home, half, flash: 1, ...(slide ? { slide } : {}) }));
    this.news.push({ e: 'redraw' });
    return true;
  }
  /** Once a run, with the perk: some of them get up again, and what was closest is thrown back. */
  private wind() {
    this.second = 0; this.squad = Math.max(6, Math.round(this.peak * this.perks.wind * 0.12));
    this.news.push({ e: 'wind', n: this.squad }); this.balls.n = 0;
    for (let i = 0; i < this.foes.n; i++) { const f = this.foes.items[i]!; if (f.z < 14) f.hp = 0; }
    this.power.shield = Math.max(this.power.shield, 2.5);
    if (this.boss) this.boss.t = Math.min(this.boss.t, 8); // thrown back too, and patient again
  }
  /** The goose keeps to the emptier side of the squad and lays an egg at whatever is toughest among the near ones. */
  private moveGoose() {
    const g = this.goose, side = this.x > 1 ? -1 : this.x < -1 ? 1 : g.x < this.x ? -1 : 1, want = clamp(this.x + side * (squadRadius(this.squad) + 0.75), -ROAD + 0.4, ROAD - 0.4);
    g.x += clamp(want - g.x, -14 * STEP, 14 * STEP); g.honk = Math.max(0, g.honk - STEP * 3); g.load += STEP;
    if (g.load < [0, 1.5, 1, 0.65][this.perks.goose]!) return;
    let at: { x: number; z: number; vx: number; vz: number } | null = null, most = 0;
    for (let i = 0; i < this.foes.n; i++) { const f = this.foes.items[i]!, v = (f.hp + f.armour) / (6 + f.z); if (f.z > 2 && f.z < 30 && v > most) { most = v; at = f; } }
    if (!at && this.boss) at = this.boss;
    if (!at) return;
    const t = at.z / WEAPONS.rocket.speed;
    this.addBullet(g.x, 0.6, Math.atan2(at.x + at.vx / STEP * t - g.x, at.z + at.vz / STEP * t), this.strength * 0.4, 0, 'rocket');
    g.load = 0; g.honk = 1; this.news.push({ e: 'honk', x: g.x });
  }

  private apply(g: Gate) {
    const before = this.squad;
    this.gatesUsed++; if (!isGood(g)) this.red++;
    this.change(g.op, Math.trunc(g.v), g.v > 0 ? this.up.gates : 0);
    if (g.also) this.change(g.also.op, g.also.v, 0);
    this.squad = clamp(this.squad, 0, MAX_SQUAD); this.peak = Math.max(this.peak, this.squad);
    this.news.push({ e: 'gate', good: isGood(g), gate: g, gain: this.squad - before, x: this.x });
  }
  private change(op: GateOp, v: number, extra: number) {
    if (op === 'add') this.squad += v + extra;
    if (op === 'mul') this.squad = Math.round(this.squad * v);
    if (op === 'div') this.squad = Math.max(1, Math.ceil(this.squad / v));
    if (op === 'rate') this.rateMul = Math.max(0.5, this.rateMul + v / 100);
    if (op === 'dmg') this.dmgMul = Math.max(0.5, this.dmgMul + v / 100);
    if (op === 'star') { this.level = Math.min(LEVEL_BOOST.length - 1, this.level + v); this.news.push({ e: 'weapon', w: this.weapon, level: this.level }); }
    if (op === 'spread') this.spread = Math.min(3, this.spread + 1);
  }
  private reward(c: Crate) {
    const w = c.reward;
    this.news.push({ e: 'break', x: c.x, z: c.z, reward: w });
    if (w.kind === 'squad') { this.squad = Math.min(MAX_SQUAD, this.squad + w.v); this.peak = Math.max(this.peak, this.squad); }
    if (w.kind === 'coins') this.found += w.v;
    if (w.kind === 'boom') this.blast(c.x, c.z, 4.6, c.max * 1.5);
    if (w.kind === 'weapon') {
      if (w.w === this.weapon) this.level = Math.min(LEVEL_BOOST.length - 1, this.level + 1); else { this.weapon = w.w; this.level = this.perks.stars ? Math.max(0, this.level - 2 + this.perks.stars) : 0; }
      this.crates0++;
      this.news.push({ e: 'weapon', w: this.weapon, level: this.level });
    }
  }
  private blast(x: number, z: number, r: number, dmg: number) {
    this.news.push({ e: 'blast', x, z, r });
    let popped = 0;
    for (let i = this.foes.n - 1; i >= 0; i--) { const f = this.foes.items[i]!; if ((f.x - x) ** 2 + (f.z - z) ** 2 < (r + f.r) ** 2) { const up = f.hp > 0; this.damage(f, dmg, 5); if (up && f.hp <= 0) popped++; } }
    this.boom = Math.max(this.boom, popped);
  }
  /** Hurts one enemy. The dead are cleared up after all bullets have moved. */
  private damage(f: Foe, dmg: number, kick: number) {
    if (f.hp <= 0) return;
    if (f.armour > 0) {
      f.armour -= dmg; f.flash = 0.6;
      if (f.armour <= 0) this.news.push({ e: 'shell', x: f.x, z: f.z });
      return;
    }
    f.hp -= dmg; f.flash = 1; f.kick = Math.min(5, f.kick + kick / (f.r * 2.2));
  }
  /** Anything that touches the squad. A shield takes it all. */
  private contact(n: number, x: number, z: number) { if (this.power.shield > 0) this.news.push({ e: 'saved', x, z }); else this.hurt(n, x, z); }
  private hurt(n: number, x: number, z: number) {
    const gone = Math.min(this.squad, this.standing ? Math.ceil(n / 2) : n);
    if (!gone) return;
    this.squad -= gone; this.lost += gone;
    this.news.push({ e: 'lose', n: gone, x, z });
  }

  private moveBullets() {
    const foes = this.foes.items, boss = this.boss, bossR = boss ? BOSSES[boss.id].r : 0;
    each: for (let i = this.bullets.n - 1; i >= 0; i--) {
      const b = this.bullets.items[i]!, z0 = b.z;
      b.x += b.vx; b.z += b.vz; b.left -= b.vz;
      if (b.left <= 0 || Math.abs(b.x) > ROAD + 0.6) { this.bullets.drop(i); continue; }
      for (const g of this.gates) if (!g.used && z0 < g.z && b.z >= g.z) {
        const gate = g.gates[throughGate(g, b.x)];
        if (gate?.wrap) {
          gate.wrap = Math.max(0, gate.wrap - b.push); gate.flash = 1;
          this.news.push(gate.wrap ? { e: 'tick', x: b.x, z: g.z } : { e: 'open', x: gate.x, z: g.z, good: isGood(gate) });
          this.bullets.drop(i); continue each;
        }
        if (gate?.cap === undefined || gate.v >= gate.cap) continue;
        // Counted per volley, not per soldier, so the number rises at a speed you can read.
        gate.v = Math.min(gate.cap, gate.v + b.push * (gate.op === 'add' ? 1 : 2)); gate.flash = 1;
        this.news.push({ e: 'tick', x: b.x, z: g.z });
        this.bullets.drop(i); continue each;
      }
      for (let c = this.crates.length - 1; c >= 0; c--) {
        const box = this.crates[c]!;
        if (Math.abs(b.x - box.x) > box.half || b.z < box.z - 0.8 || z0 > box.z + 0.8) continue;
        box.hp -= b.dmg; box.flash = 1;
        this.news.push({ e: 'hit', x: b.x, z: box.z - 0.8, big: false });
        if (b.splash) this.blast(b.x, box.z, b.splash, b.dmg);
        if (box.hp <= 0) { this.crates.splice(c, 1); this.reward(box); }
        this.bullets.drop(i); continue each;
      }
      if (boss && Math.abs(b.x - boss.x) < bossR && b.z > boss.z - 1 && z0 < boss.z + 1) {
        if (boss.guard > 0) { this.news.push({ e: 'saved', x: b.x, z: boss.z - 1.2 }); this.bullets.drop(i); continue; }
        boss.hp -= b.dmg; boss.flash = 1;
        this.news.push({ e: 'hit', x: b.x, z: boss.z - 1.2, big: false });
        if (b.splash) this.blast(b.x, boss.z - 1, b.splash, b.dmg);
        this.bullets.drop(i); continue;
      }
      for (let k = this.balls.n - 1; k >= 0; k--) {
        const o = this.balls.items[k]!;
        if (Math.abs(b.x - o.x) > o.r + 0.1 || b.z < o.z - o.r || z0 > o.z + o.r) continue;
        o.hp -= b.dmg; o.flash = 1;
        if (o.hp <= 0) { this.news.push({ e: 'bump', x: o.x, z: o.z }); this.balls.drop(k); }
        this.bullets.drop(i); continue each;
      }
      const from = clamp((z0 - 1.1) | 0, 0, BINS - 1), to = clamp((b.z + 1.1) | 0, 0, BINS - 1);
      for (let s = from; s <= to; s++) for (let id = this.bins[s]!; id >= 0; id = foes[id]!.next) {
        const f = foes[id]!;
        if (f.hp <= 0 || Math.abs(b.x - f.x) > f.r + 0.12 || b.z < f.z - f.r || z0 > f.z + f.r) continue;
        const tag = f.seed;
        if (b.last === tag) continue; // a pencil passes through each enemy once
        b.last = tag;
        this.news.push({ e: 'hit', x: b.x, z: f.z - f.r, big: b.splash > 0 });
        if (b.splash) this.blast(b.x, f.z, b.splash, b.dmg); else this.damage(f, b.dmg, 1.6);
        if (b.pierce-- <= 0) { this.bullets.drop(i); continue each; }
      }
    }
    for (let i = this.foes.n - 1; i >= 0; i--) {
      const f = foes[i]!;
      if (f.hp > 0) continue;
      this.kills++;
      if (this.power.coins > 0 && this.rush < 14) { this.rush++; this.found++; this.news.push({ e: 'coin', x: f.x, z: f.z }); }
      this.news.push({ e: 'pop', x: f.x, z: f.z, kind: f.kind });
      const { kind, x, z, max } = f;
      this.foes.drop(i);
      if (kind === 'fuse') this.blast(x, z, 2.6, max * 2.2);
      if (kind === 'thief') { this.found += LOOT; this.news.push({ e: 'loot', x, z, n: LOOT }); }
      if (kind === 'splitter') for (const side of [-0.5, 0.5]) this.addFoe('mini', x + side, z + 0.5, max / ENEMIES.splitter.hp);
    }
  }

  private moveBoss(b: Boss) {
    const kind = BOSSES[b.id];
    b.t += STEP; b.flash = Math.max(0, b.flash - STEP * 7); b.attack = Math.max(0, b.attack - STEP); b.guard = Math.max(0, b.guard - STEP);
    if (!b.angry && b.hp < b.max * 0.4) { b.angry = true; b.wait = Math.max(b.wait, 1); }
    // Walks in, then sways. After 40 seconds it loses patience and comes closer, so no fight lasts for ever.
    const x = Math.sin(b.t * (b.angry ? 0.95 : 0.7)) * kind.sway, z = Math.max(b.t > 40 ? 25 - (b.t - 40) * 1.1 : 25, 34 - b.t * 5);
    b.vx = x - b.x; b.vz = z - b.z; b.x = x; b.z = z;
    if (z < 2) { this.hurt(this.squad, b.x, 0); return; }
    if (b.hp <= 0) {
      this.boss = null; this.strips.length = 0; this.kills++;
      this.news.push({ e: 'bossdown', x: b.x, z: b.z });
      for (let i = 0; i < this.foes.n; i++) this.foes.items[i]!.hp = 0;
      this.balls.n = 0; this.bosses++;
      if (this.perks.bounty) {
        const more = Math.max(5, Math.round(this.squad * this.perks.bounty * 0.15)); this.squad = Math.min(MAX_SQUAD, this.squad + more); this.peak = Math.max(this.peak, this.squad);
        this.power.shield = this.seconds('shield'); this.dmgMul *= 1 + this.perks.bounty * 0.1; this.news.push({ e: 'bounty', n: more });
      }
      return;
    }
    b.wait -= STEP;
    if (b.wait > 0) return;
    b.wait = this.attack(b, kind.moves[b.move++ % kind.moves.length]!) * (b.angry ? 0.8 : 1);
    b.attack = 1.2;
  }
  private attack(b: Boss, what: Attack): number {
    const warn = b.angry ? 1.05 : 1.3, strip = (x: number, w: number, t: number, later = 0) => this.strips.push({ x, w, t: t + later, warn: t });
    if (what === 'slam') { strip(clamp(this.x, -ROAD + 1.5, ROAD - 1.5), 1.5, warn); this.news.push({ e: 'warn' }); return 2.6; }
    if (what === 'double') { for (const x of [-3.4, 3.4]) strip(x, 1.6, warn); strip(0, 1.6, warn, warn + 0.1); this.news.push({ e: 'warn' }); return 4; }
    if (what === 'gap') { // everything except one clear lane
      const gap = (Math.floor(this.r() * 3) - 1) * 3;
      const edge = 1.95, l = gap - edge + ROAD, r = ROAD - gap - edge;
      if (l > 0.2) strip(-ROAD + l / 2, l / 2, warn + 0.7);
      if (r > 0.2) strip(ROAD - r / 2, r / 2, warn + 0.7);
      this.news.push({ e: 'warn' }); return 3.6;
    }
    if (what === 'march') { // one lane after another, from one edge to the other: wait, then step onto what has already gone off
      const way = this.r() < 0.5 ? -1 : 1;
      for (const k of [0, 1, 2]) strip((k - 1) * 3.35 * way, 1.6, warn, k * 0.75);
      this.news.push({ e: 'warn' }); return 4.4;
    }
    if (what === 'bounce') {
      for (const x of [-1, 1]) { const o = this.balls.add(); if (o) { o.x = clamp(b.x + x * 1.4, -4, 4); o.z = b.z - 2; o.vz = -8.5 * STEP; o.vx = x * (5 + this.r() * 2) * STEP; o.r = 0.7; o.hp = b.max * 0.035; o.flash = 0; o.bounce = true; } }
      return 2.7;
    }
    if (what === 'guard') { b.guard = GUARD; this.news.push({ e: 'guard' }); strip(clamp(this.x, -ROAD + 1.5, ROAD - 1.5), 1.5, warn); return GUARD + 0.3; }
    if (what === 'balls') {
      for (const x of [-3, 0, 3]) { const o = this.balls.add(); if (o) { o.x = clamp(b.x + x * 0.6, -4, 4); o.z = b.z - 2 - Math.abs(x) * 0.6; o.vz = -11 * STEP; o.vx = clamp((x * 0.9 + this.x * 0.35 - o.x) / 2.2, -4, 4) * STEP; o.r = 0.6; o.hp = b.max * 0.03; o.flash = 0; o.bounce = false; } }
      return 2.8;
    }
    const foe = b.max / 90;
    for (let i = 0; i < 12; i++) this.addFoe(i % 4 === 0 ? 'runner' : 'walker', b.x + ((i % 6) - 2.5) * 0.95, b.z - 1.5 + Math.floor(i / 6) * 1.1, foe);
    return 3.2;
  }
  private moveStrips() {
    this.calm = Math.max(0, this.calm - STEP);
    for (let i = this.strips.length - 1; i >= 0; i--) {
      const s = this.strips[i]!;
      if (s.t > s.warn && s.t - STEP <= s.warn) this.news.push({ e: 'warn' });
      s.t -= STEP;
      if (s.t > 0) continue;
      this.strips.splice(i, 1);
      this.news.push({ e: 'slam', x: s.x, w: s.w });
      const near = squadRadius(this.squad) * 0.9, inside = Math.min(this.x + near, s.x + s.w) - Math.max(this.x - near, s.x - s.w);
      if (inside > 0.12 && !this.calm) { const part = Math.min(1, inside / (near * 2)); this.contact(1 + Math.floor(part * 0.4 * this.squad), this.x, 0.5); this.calm = 0.3; }
    }
  }
}
export function clamp(v: number, lo: number, hi: number) { return v < lo ? lo : v > hi ? hi : v; }
