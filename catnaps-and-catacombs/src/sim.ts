// The rules, with no drawing. `step(g)` is a tenth of a second; what happened is left in `g.events` for draw.ts and sound.ts while `g.watch` is on.
// Same save, same steps: chance comes only from `run.seed`. `away` works out hours at once and has to agree with stepping (test/sim.test.ts).
import { AREA, BONDS, BOTH_AT, CATS, CAT_IDS, DEEPEST, HABIT_AT, ITEMS, ITEM_MAX, LAST, OPENS, ROOMS, TRAIN, TRICK_AT, WHOLE_LEVELS, WINGS, itemMods, itemOf, places, sewCost, trainCost } from './data.ts';
import type { Ability, HeroId, Mods, Stat } from './data.ts';
import { FOES, standing } from './foes.ts';
import type { Trait } from './foes.ts';
import { isBoss, placeOf } from './areas.ts';
import { NAP_AT, TREE, dreamsFor, nodeCost, nodeOf, oddOf, spentOn } from './dreams.ts';
import { MOST, freshRun, joined, seats, spot } from './store.ts';
import type { Place, Save, Spot, Team } from './store.ts';
export const DT = 0.1, SECOND = 10;

export type Cat = {
  id: HeroId; row: 0 | 1; at: number; level: number; claw: boolean; hp: number; max: number; atk: number; rate: number; cool: number; charge: number; cd: number;
  crit: number; power: number; guard: number; heal: number; lure: number; late: number; regen: number; echo: number; up: boolean; ready: boolean; does: Ability;
  shield: number; taunt: number; stun: number; down: boolean; got: boolean;
};
export type Foe = {
  key: number; id: string; at: number; hp: number; max: number; hit: number; rate: number; cool: number; size: number; stun: number; slow: number; mark: number; dot: number; dotFor: number;
  big: number; mood: number; gone: boolean; traits: Trait[];
};
export type Event =
  | { k: 'hit'; cat: number; foe: number; n: number; crit: boolean } | { k: 'ouch'; foe: number; cat: number; n: number } | { k: 'cast'; cat: number; name: string }
  | { k: 'big'; foe: number; name: string } | { k: 'gone'; foe: number } | { k: 'down' | 'up'; cat: number } | { k: 'mend'; cat: number; n: number }
  | { k: 'room' | 'won' | 'lost' | 'floor' | 'boop' } | { k: 'find'; id: string; level: number } | { k: 'friend'; id: string } | { k: 'coin'; n: number } | { k: 'come'; foe: number };
export type Game = {
  s: Save; cats: Cat[]; foes: Foe[]; phase: 'walk' | 'fight' | 'nap'; t: number; watch: boolean; events: Event[]; key: number;
  party: Record<Stat, number>; dps: number; power: number; wall: number; // `wall`: the party's power when it last had to turn back
  haste: number; hasteFor: number; might: number; mightFor: number; windUsed: boolean; hopes: number; sec: number; fresh: boolean;
  deeds: string[]; // special achievements just met: main.ts passes them on
};
const ZERO = (): Record<Stat, number> => ({ atk: 0, hp: 0, rate: 0, heal: 0, crit: 0, power: 0, charge: 0, guard: 0, kibble: 0, buttons: 0, finds: 0, dreams: 0, lure: 0, late: 0, regen: 0, echo: 0, alone: 0, up: 0, ready: 0 });
const add = (to: Record<Stat, number>, m: Mods, times = 1) => { for (const k in m) to[k as Stat] += m[k as Stat]! * times; };
export function chance(s: Save): number { // mulberry32
  let t = (s.run.seed = (s.run.seed + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const say = (g: Game, e: Event) => { if (g.watch) g.events.push(e); };

// ---- who is in the party, and how strong
export const opened = (s: Save, id: string) => s.deep >= OPENS.find(o => o.id === id)!.at;
export const teamOf = (s: Save): Team => s.teams[s.team];
/** Who really goes along, after the rule of an odd dream. Never nobody: Toby always turns up. */
export function party(s: Save): { front: HeroId[]; back: HeroId[] } {
  let { front, back } = teamOf(s); const odd = s.run.odd, most = odd === 'alone' ? 1 : odd === 'three' ? 3 : 6;
  if (odd === 'claws') { front = front.filter(c => CATS[c].claw); back = back.filter(c => CATS[c].claw); }
  front = front.slice(0, most); back = back.slice(0, Math.max(0, most - front.length));
  return front.length + back.length ? { front, back } : { front: ['fighter'], back: [] };
}
export const bondsOf = (cats: HeroId[]) => {
  const claws = cats.filter(c => CATS[c].claw).length, magic = cats.length - claws;
  return BONDS.filter(b => (b.who ? b.who.every(c => cats.includes(c)) : claws >= (b.claw ?? 0) && magic >= (b.magic ?? 0)));
};
export const levelOf = (s: Save, id: HeroId) => s.run.levels[id] ?? 1;
export function abilityOf(s: Save, id: HeroId): Ability {
  const pick = s.picks[id]?.[0] ?? 0, base = CATS[id].ability.does;
  return pick && levelOf(s, id) >= TRICK_AT ? { ...base, ...CATS[id].tricks[pick - 1].does } : base;
}
export const friends = (s: Save) => Object.keys(s.slept).filter(id => standing(id, s.slept[id]) >= 2);
const roomsOn = (s: Save, place: Place, floor: number) => (place === 'stairs' && isBoss(floor) ? 1 : ROOMS - (s.tree.feet ? 1 : 0));
export const rooms = (s: Save) => roomsOn(s, s.run.place, here(s).floor);
export const here = (s: Save): Spot => s.run.spots[s.run.place];

/** Works out everybody's strength again. Call after anything that changes it. Cats keep their share of health. */
export function refresh(g: Game) {
  const s = g.s, { front, back } = party(s), ids = [...front, ...back], old = new Map(g.cats.map(c => [c.id, c])), p = ZERO(), tree = ZERO();
  if (opened(s, 'bonds')) for (const b of bondsOf(ids)) add(p, b.mods);
  for (const id of s.camp) add(p, FOES[id].friend.mods, standing(id, s.slept[id]) - 1);
  for (const o of s.done) add(p, oddOf(o)!.mods);
  if (s.tree.purr) { const n = 0.01 * s.tree.purr * friends(s).length; add(p, { atk: n, hp: n }); }
  for (const n of TREE) if (n.mods && s.tree[n.id]) add(tree, n.mods, s.tree[n.id]);
  const worn = s.run.odd === 'bare' ? {} : teamOf(s).worn; const chair = 1.25 ** (s.tree.chair ?? 0); let dps = 0, health = 0;
  g.cats = ids.map((id, i) => {
    const c = CATS[id], L = levelOf(s, id), row: 0 | 1 = i < front.length ? 0 : 1, m = ZERO(), was = old.get(id), rows = opened(s, 'rows');
    for (const w of worn[id] ?? []) if (w && s.gear[w]) add(m, itemMods(itemOf(w)!, s.gear[w]));
    const habit = s.picks[id]?.[1]; if (L >= BOTH_AT && opened(s, 'both')) for (const h of c.habits) add(m, h.mods); else if (habit && L >= HABIT_AT) add(m, c.habits[habit - 1].mods);
    for (const k of ['kibble', 'buttons', 'finds'] as const) p[k] += m[k]; // one cat's toast feeds everybody
    const alone = m.alone && (row ? back : front).length === 1 ? m.alone : 0, does = abilityOf(s, id), size = WHOLE_LEVELS(L);
    const max = c.hp * size * (1 + m.hp) * (1 + p.hp) * (1 + tree.hp) * chair, atk = c.atk * size * Math.max(0.1, 1 + m.atk + alone) * (1 + p.atk) * (1 + tree.atk) * chair * (row === 0 && rows ? 1.2 : row === 1 && !c.far ? 0.6 : 1);
    const rate = c.rate / Math.max(0.2, (1 + m.rate) * (1 + p.rate + tree.rate)), power = (1 + m.power) * (1 + p.power + tree.power), crit = 0.05 + m.crit + p.crit + tree.crit;
    const guard = Math.max(0.3, 1 + m.guard + p.guard + tree.guard), cd = does.cd / Math.max(0.3, 1 + m.charge + p.charge + tree.charge);
    dps += atk / rate * (1 + crit); health += max * guard;
    return { id, row, at: row ? i - front.length : i, level: L, claw: c.claw, max, hp: was ? max * was.hp / was.max : max, atk, rate, cool: was?.cool ?? rate * 0.5, charge: Math.min(was?.charge ?? 0, cd), cd, crit, power, guard,
      heal: Math.max(0, (1 + m.heal) * (1 + p.heal + tree.heal)), lure: m.lure, late: m.late, regen: m.regen, echo: m.echo, up: m.up > 0, ready: m.ready > 0, does,
      shield: was?.shield ?? 0, taunt: was?.taunt ?? 0, stun: was?.stun ?? 0, down: was?.down ?? false, got: was?.got ?? false };
  });
  for (const k of ['kibble', 'buttons', 'finds', 'dreams'] as const) p[k] = (1 + p[k]) * (1 + tree[k]) - 1;
  g.party = p; g.dps = dps; g.power = Math.sqrt(dps * health);
}
export function newGame(s: Save): Game {
  const g: Game = { s, cats: [], foes: [], phase: 'walk', t: 0, watch: false, events: [], key: 0, party: ZERO(), dps: 0, power: 0, wall: 0, haste: 0, hasteFor: 0, might: 0, mightFor: 0, windUsed: false, hopes: 0, sec: 0, fresh: false, deeds: [] };
  refresh(g); return g;
}

// ---- monsters
// A little gentler from floor 52 on: before, active players stood in front of floors 72 and 84 for hours.
const grow = (floor: number, by: number, later: number) => by ** (Math.min(floor, 52) - 1) * later ** Math.max(0, floor - 52);
export const foeHp = (floor: number) => 100 * grow(floor, 1.145, 1.135);
export const foeHit = (floor: number) => 3.4 * grow(floor, 1.13, 1.12);
export const kibbleAt = (floor: number) => 0.6 * 1.2 ** (floor - 1);
const WALK = 1.4, NAP = 5;
export function makeFoe(g: Game, id: string, floor: number, scale = 1): Foe {
  const f = FOES[id], size = f.size * scale, boss = !!f.big, rate = f.rate * (f.traits.includes('heavy') ? 1.5 : 1) * (g.s.run.odd === 'quick' ? 0.5 : 1), hp = foeHp(floor) * size;
  return { key: ++g.key, id, at: 0, hp, max: hp, hit: foeHit(floor) * size * (boss ? 0.44 : 1) * f.rate * (f.traits.includes('heavy') ? 1.5 : 1), rate, cool: rate * (0.5 + 0.5 * chance(g.s)), size, stun: 0, slow: 0, mark: 0, dot: 0, dotFor: 0, big: f.big ? f.big.every * 0.6 : 0, mood: 0, gone: false, traits: f.traits };
}
export const MOST_FOES = 5;
function fill(g: Game) {
  const { s } = g, at = here(s), foes: Foe[] = [];
  if (s.run.place === 'stairs' && isBoss(at.floor)) foes.push(makeFoe(g, placeOf(at.floor).boss, at.floor));
  else {
    const wing = s.run.place === 'stairs' ? null : WINGS[s.run.place], pool = wing?.pool ?? placeOf(at.floor).pool, scale = wing?.size ?? 1;
    let weight = (at.floor < 3 ? 1 : at.floor < 8 ? 1.5 : 1.8 + chance(s) * 0.8) * (wing ? 1.15 : 1);
    // The first rooms of a place show who lives there, one after another.
    const show = !wing && at.room < 4 ? pool.find(id => !s.slept[id]) : undefined;
    while (weight > 0.25 && foes.length < MOST_FOES) { const id = foes.length === 0 && show ? show : pool[Math.floor(chance(s) * pool.length)]; foes.push(makeFoe(g, id, at.floor, scale)); weight -= FOES[id].size * scale; }
  }
  foes.forEach((f, i) => { f.at = i; }); g.foes = foes;
}

// ---- a fight
const liveFoes = (g: Game) => { let n = 0; for (const f of g.foes) if (!f.gone) n++; return n; };
/** How well a hit works on this monster. */
export function suits(claw: boolean, id: HeroId | null, f: Pick<Foe, 'traits' | 'id' | 'mood'>): number {
  let x = 1; const c = id && CATS[id];
  for (const t of f.traits) {
    if (t === 'armour' && claw && !(c && c.pierce)) x *= 0.55; else if (t === 'ghostly') x *= claw ? 0.6 : 1.25;
    else if (t === 'proof' && !claw) x *= 0.55; else if (t === 'flying' && claw) x *= id === 'ranger' ? 1.5 : c && c.air ? 1 : 0.6;
  }
  if (c && c.bonks && FOES[f.id].big) x *= 2;
  if (f.id === 'sphinx' && f.mood) x *= (f.mood === 1) === claw ? 0.5 : 1.2;
  return x;
}
function hurt(g: Game, c: Cat, i: number, f: Foe, times: number, loud = true) {
  if (f.gone) return;
  const crit = chance(g.s) < c.crit, n = c.atk * times * suits(c.claw, c.id, f) * (crit ? 2 : 1) * (f.mark > 0 ? 1.3 : 1) * (1 + (g.mightFor > 0 ? g.might : 0)) * (c.late ? 1 + c.late : 1);
  f.hp -= n; if (loud) say(g, { k: 'hit', cat: i, foe: f.key, n, crit });
  if (f.hp <= 0) asleep(g, f);
}
function asleep(g: Game, f: Foe) {
  f.gone = true; f.hp = 0; say(g, { k: 'gone', foe: f.key });
  slept(g, f.id, g.s.run.place === 'attic' ? 2 : 1);
  const wing = g.s.run.place === 'stairs' ? null : WINGS[g.s.run.place];
  const n = kibbleAt(here(g.s).floor) * f.size * (f.traits.includes('greedy') ? 2 : 1) * (wing?.kibble ?? 1); feed(g, n * (g.s.run.odd === 'hungry' ? 0.5 : 1) * (1 + g.party.kibble));
}
function slept(g: Game, id: string, n: number) {
  const was = standing(id, g.s.slept[id]); g.s.slept[id] = (g.s.slept[id] ?? 0) + n; const now = standing(id, g.s.slept[id]);
  if (now > was && now >= 2) { say(g, { k: 'friend', id }); if (g.s.camp.includes(id) || g.s.tree.purr) g.fresh = true; }
}
export function feed(g: Game, n: number) { const r = g.s.run; r.kibble = Math.min(MOST, r.kibble + n); r.earned = Math.min(MOST, r.earned + n); say(g, { k: 'coin', n }); }
/** Who a cat goes for: flying ones for Triscuit, the healthiest for Cassian, otherwise the nearest. */
function target(g: Game, id: HeroId): Foe | null {
  const c = CATS[id]; let best: Foe | null = null;
  for (const f of g.foes) if (!f.gone) {
    if (!best) { best = f; if (!c.strongest && id !== 'ranger') return best; } else if (c.strongest ? f.hp > best.hp : f.traits.includes('flying') && !best.traits.includes('flying')) best = f;
  }
  return best;
}
const mostHurt = (g: Game) => { let best: Cat | null = null; for (const c of g.cats) if (!c.down && c.hp < c.max && (!best || c.hp / c.max < best.hp / best.max)) best = c; return best; };
function mend(g: Game, c: Cat | null, n: number, loud = false) {
  if (!c || c.down || g.s.run.odd === 'dry') return;
  const got = Math.min(c.max - c.hp, n); c.hp += got; if (loud && got > c.max * 0.02) say(g, { k: 'mend', cat: g.cats.indexOf(c), n: got });
}
function cast(g: Game, c: Cat, i: number) {
  const a = c.does, x = c.power; say(g, { k: 'cast', cat: i, name: nameOf(g.s, c.id) });
  if (a.taunt) c.taunt = a.taunt;
  if (a.shield) c.shield = Math.max(c.shield, a.shield * c.atk * x);
  if (a.cover) for (const o of g.cats) if (!o.down) o.shield = Math.max(o.shield, a.cover * c.atk * x);
  if (a.heal) for (const o of g.cats) mend(g, o, a.heal * c.atk * x * c.heal, true);
  if (a.mend) mend(g, mostHurt(g), a.mend * c.atk * x * c.heal, true);
  if (a.haste) { g.haste = Math.max(g.hasteFor > 0 ? g.haste : 0, a.haste * Math.sqrt(x)); g.hasteFor = 5; }
  if (a.might) { g.might = a.might * Math.sqrt(x); g.mightFor = 5; }
  if (a.kibble) feed(g, a.kibble * kibbleAt(here(g.s).floor) * (1 + g.party.kibble));
  const one = (f: Foe, dmg: number) => {
    if (a.stun) f.stun = Math.max(f.stun, a.stun * (FOES[f.id].big ? 0.5 : 1));
    if (a.slow) f.slow = Math.max(f.slow, a.slow);
    if (a.dot) { f.dot = a.dot * c.atk * x * suits(c.claw, c.id, f); f.dotFor = 4; }
    if (dmg) hurt(g, c, i, f, dmg * x);
  };
  if (a.mark) for (const f of g.foes) if (!f.gone) f.mark = a.mark;
  if (a.hit === 'all') { for (const f of [...g.foes]) if (!f.gone) one(f, a.dmg ?? 0); }
  else if (a.hit === 'some') for (let k = 0; k < (a.n ?? 1); k++) { const n = liveFoes(g); if (!n) break; let pick = Math.floor(chance(g.s) * n); for (const f of g.foes) if (!f.gone && pick-- === 0) { one(f, a.dmg ?? 0); break; } }
  else if (a.hit) { let f = target(g, c.id); if (a.hit === 'back') for (const o of g.foes) if (!o.gone) f = o; if (f) one(f, a.dmg ?? 0); }
}
export function nameOf(s: Save, id: HeroId) { const p = s.picks[id]?.[0]; return p && levelOf(s, id) >= TRICK_AT ? CATS[id].tricks[p - 1].name : CATS[id].ability.name; }
function ouch(g: Game, f: Foe, c: Cat, n: number) {
  let left = n / c.guard; if (c.shield > 0) { const s = Math.min(c.shield, left); c.shield -= s; left -= s; }
  c.hp -= left; const i = g.cats.indexOf(c); say(g, { k: 'ouch', foe: f.key, cat: i, n: left });
  if (c.hp > 0) return;
  if ((c.up && !c.got) || (g.s.tree.wind && !g.windUsed)) { if (c.up && !c.got) c.got = true; else g.windUsed = true; c.hp = c.max * 0.4; say(g, { k: 'up', cat: i }); return; }
  c.hp = 0; c.down = true; c.shield = 0; say(g, { k: 'down', cat: i });
}
/** Whom a monster picks on: Toby's stance first, then the front row, then the back. Sneaky ones, and one odd dream, turn that round. */
function victim(g: Game, f: Foe, back = false): Cat | null {
  let sum = 0; const wantBack = back !== (g.s.run.odd === 'back') || (f.traits.includes('sneaky') && g.s.run.odd !== 'back'), row = g.cats.some(c => !c.down && c.row === (wantBack ? 1 : 0)) ? (wantBack ? 1 : 0) : wantBack ? 0 : 1;
  for (const c of g.cats) { if (c.down) continue; if (c.taunt > 0) return c; if (c.row === row || c.lure) sum += 1 + 3 * c.lure; }
  let r = chance(g.s) * sum;
  for (const c of g.cats) if (!c.down && (c.row === row || c.lure) && (r -= 1 + 3 * c.lure) <= 0) return c;
  return g.cats.find(c => !c.down) ?? null;
}
function special(g: Game, f: Foe) {
  const b = FOES[f.id].big!, name = b.name, hit = f.hit * 1.6; say(g, { k: 'big', foe: f.key, name });
  switch (b.does) {
    case 'call': case 'raise': if (liveFoes(g) < 3) { const o = makeFoe(g, b.calls!, here(g.s).floor, 0.8), gap = [1, 2, 3, 4].find(i => !g.foes.some(x => !x.gone && x.at === i)) ?? 4; o.at = gap; g.foes = g.foes.filter(x => !x.gone || x.at !== gap); g.foes.push(o); say(g, { k: 'come', foe: o.key }); } break;
    case 'smash': { const c = victim(g, f); if (c) ouch(g, f, c, hit * 1.7); break; }
    case 'charge': for (const c of g.cats) if (!c.down && c.row === 1) ouch(g, f, c, hit * 0.75); break;
    case 'heads': f.mood = Math.min(5, f.mood + 1); break;
    case 'stare': for (let i = 0; i < 2; i++) { const c = g.cats[Math.floor(chance(g.s) * g.cats.length)]; if (!c.down) c.stun = 2.5; } break;
    case 'riddle': f.mood = f.mood === 1 ? 2 : 1; break;
    case 'breath': for (const c of g.cats) if (!c.down) ouch(g, f, c, hit * 0.75); break;
  }
}
function begin(g: Game) {
  g.phase = 'fight'; g.t = 0; g.windUsed = false; g.hasteFor = g.mightFor = 0;
  for (const c of g.cats) { c.stun = c.late ? 4 : 0; c.taunt = 0; c.shield = 0; c.got = false; c.cool = c.rate * (0.3 + 0.7 * chance(g.s)); if (c.ready) c.charge = c.cd; }
}
/** One tenth of a second. */
export function step(g: Game) {
  const s = g.s; g.t += DT; s.run.time += DT;
  if (++g.sec >= SECOND) { g.sec = 0; if (s.auto && s.tree.train) trainAll(g); }
  if (g.fresh) { g.fresh = false; refresh(g); }
  if (g.phase !== 'fight') { if (g.t >= (g.phase === 'nap' ? NAP : WALK)) begin(g); return; }
  const speed = 1 + (g.hasteFor > 0 ? g.haste : 0); g.hasteFor -= DT; g.mightFor -= DT;
  for (let i = 0; i < g.cats.length; i++) {
    const c = g.cats[i]; if (c.down) continue;
    c.taunt -= DT; if (c.regen) mend(g, c, c.max * c.regen * DT);
    if (c.stun > 0) { c.stun -= DT; continue; }
    c.charge += DT * speed; c.cool -= DT * speed;
    if (c.charge >= c.cd) { c.charge = 0; cast(g, c, i); if (c.echo && chance(s) < c.echo) cast(g, c, i); }
    if (c.cool <= 0) {
      c.cool += c.rate; const f = target(g, c.id); if (!f) break;
      const base = CATS[c.id]; hurt(g, c, i, f, 1);
      if (base.splash) for (const o of g.foes) if (o !== f && !o.gone) hurt(g, c, i, o, base.splash, false);
      if (base.mends) mend(g, mostHurt(g), base.mends * c.atk * c.heal);
    }
  }
  for (const f of g.foes) {
    if (f.gone) continue;
    f.mark -= DT; if (f.dotFor > 0) { f.dotFor -= DT; f.hp -= f.dot * DT; if (f.hp <= 0) { asleep(g, f); continue; } }
    if (f.traits.includes('mends')) f.hp = Math.min(f.max, f.hp + f.max * (FOES[f.id].big ? 0.004 : 0.02) * DT);
    if (f.stun > 0) { f.stun -= DT; continue; }
    let v = f.slow > 0 ? 0.6 : 1; f.slow -= DT; if (f.id === 'hydra') v *= 1 + 0.12 * f.mood;
    if (FOES[f.id].big && (f.big -= DT) <= 0) { f.big = FOES[f.id].big!.every; special(g, f); }
    f.cool -= DT * v;
    if (f.cool <= 0) { f.cool += f.rate; const c = victim(g, f); if (c) { ouch(g, f, c, f.hit); if (f.traits.includes('stare') && !FOES[f.id].big && chance(s) < 0.2) c.stun = Math.max(c.stun, 1.5); } }
  }
  if (!liveFoes(g)) return won(g);
  if (g.cats.every(c => c.down) || g.t > (g.foes.some(f => FOES[f.id].big) ? 120 : 75)) lost(g);
}
function walk(g: Game) { fill(g); say(g, { k: 'room' }); }
function won(g: Game) {
  const s = g.s, r = s.run, at = here(s), wing = r.place === 'stairs' ? null : WINGS[r.place], boss = !wing && isBoss(at.floor); s.stats.rooms++;
  say(g, { k: 'won' });
  if (boss) {
    const n = g.cats.length, claws = g.cats.filter(c => c.claw).length, deep = at.floor >= 24;
    if (n === 1 && deep) g.deeds.push('solo'); if (n === 5 && g.cats.filter(c => !c.down).length === 1) g.deeds.push('close');
    if (deep && g.cats.every(c => c.row)) g.deeds.push('backs'); if (n >= 3 && (!claws || claws === n) && g.foes.some(f => f.id === 'sphinx')) g.deeds.push('kind');
  }
  const b = (0.35 + 0.05 * at.floor) * (wing ? wing.buttons : boss ? 8 : 1) * (1 + g.party.buttons); if (opened(s, 'sew') && b) s.buttons = Math.min(MOST, s.buttons + b);
  if (opened(s, 'gear')) { const p = Math.min(1, (boss ? 0.5 : 0.014) * (wing?.finds ?? 1) * (1 + g.party.finds)); g.hopes += p; if (chance(s) < p || (!Object.keys(s.gear).length && at.floor >= 7)) find(g); }
  for (const c of g.cats) { c.down = false; c.hp = Math.min(c.max, Math.max(c.hp, 0) + c.max * 0.35); c.stun = 0; c.shield = 0; }
  at.room++; if (at.stuck) at.held++;
  if (at.room >= rooms(s)) {
    at.room = 0;
    const again = at.stuck && at.held < 20 && g.power < g.wall * 1.05;
    if (!r.stay && !again && at.floor < DEEPEST) {
      at.floor++; if (at.floor > at.stuck) at.stuck = 0; at.held = 0;
      if (r.place === 'stairs') { r.best = Math.max(r.best, at.floor); if (at.floor > s.deep) { s.deep = at.floor; if (at.floor > LAST) s.ended = true; } if (r.odd && at.floor > oddOf(r.odd)!.goal && !s.done.includes(r.odd)) { s.done.push(r.odd); g.fresh = true; } }
      say(g, { k: 'floor' });
    }
  }
  g.phase = 'walk'; g.t = 0; walk(g);
}
/** Too much for today: one floor back up, and another go after twenty rooms or once the party has grown. */
function lost(g: Game) {
  const at = here(g.s); g.s.stats.losses++; g.wall = g.power; at.stuck = at.floor; at.held = 0; at.room = 0; at.floor = Math.max(1, at.floor - 1);
  if (g.s.run.place === 'stairs' && isBoss(at.floor)) { at.floor = Math.max(1, at.floor - 1); } // rooms to practise in, not a second boss
  for (const c of g.cats) { c.down = false; c.hp = c.max; c.stun = 0; c.shield = 0; c.charge = 0; }
  say(g, { k: 'lost' }); g.phase = 'nap'; g.t = 0; walk(g);
}
/** Something to wear: new, or a second one that mends the first. */
export function find(g: Game) {
  const s = g.s, area = Math.floor((s.deep - 1) / AREA), pool = ITEMS.filter(i => i.from <= area && (i.slot === 0 || opened(s, 'trinkets')) && (s.gear[i.id] ?? 0) < ITEM_MAX);
  if (!pool.length) { s.buttons = Math.min(MOST, s.buttons + 50); return; }
  const fresh = pool.filter(i => !s.gear[i.id]), from = fresh.length && chance(s) < 0.6 ? fresh : pool, it = from[Math.floor(chance(s) * from.length)];
  s.gear[it.id] = (s.gear[it.id] ?? 0) + 1; g.fresh = true; say(g, { k: 'find', id: it.id, level: s.gear[it.id] });
}
/** A tap on a monster. Four a second at most (main.ts), so tapping adds about a fifth. */
export function boop(g: Game, key: number): boolean {
  const f = g.foes.find(f => f.key === key && !f.gone); if (g.phase !== 'fight' || !f) return false;
  f.hp -= g.dps * 0.05; g.s.stats.boops++; say(g, { k: 'boop' }); if (f.hp <= 0) asleep(g, f); return true;
}

// ---- what the player decides
export const priceOf = (s: Save, id: HeroId, n = 1) => { const L = levelOf(s, id), one = trainCost(L) * (1 - 0.08 * (s.tree.bulk ?? 0)); return one * (TRAIN ** n - 1) / (TRAIN - 1); };
/** Levels that could be paid for now. */
export const canBuy = (s: Save, id: HeroId) => Math.min(4000 - levelOf(s, id), Math.max(0, Math.floor(Math.log1p(s.run.kibble * (TRAIN - 1) / priceOf(s, id)) / Math.log(TRAIN) + 1e-9)));
export function train(g: Game, id: HeroId, n = 1): boolean {
  const s = g.s, cost = priceOf(s, id, n); if (n < 1 || !joined(s.deep, id) || cost > s.run.kibble || levelOf(s, id) + n > 4000) return false;
  s.run.kibble -= cost; s.run.levels[id] = levelOf(s, id) + n; refresh(g); return true;
}
/** Sleep Training: the cheapest cat in the party, as long as there is kibble. */
function trainAll(g: Game) {
  const s = g.s; let any = false;
  for (let i = 0; i < 400; i++) {
    let best: HeroId | null = null; for (const c of g.cats) if (!best || levelOf(s, c.id) < levelOf(s, best)) best = c.id;
    const cost = best ? priceOf(s, best) : Infinity; if (cost > s.run.kibble || levelOf(s, best!) >= 4000) break;
    s.run.kibble -= cost; s.run.levels[best!] = levelOf(s, best!) + 1; any = true;
  }
  if (any) refresh(g);
}
export function go(g: Game, place: Place, stay = false) {
  const s = g.s, r = s.run; if (place !== 'stairs' && !opened(s, 'wings')) return;
  if (place !== r.place) { r.place = place; if (place !== 'stairs') { const q = r.spots[place], start = Math.max(1, Math.floor(r.best * 0.7)); if (q.floor < start) r.spots[place] = spot(start); } g.wall = 0; rest(g); }
  r.stay = stay;
}
/** Any floor already reached in this run. */
export function goTo(g: Game, floor: number) { const r = g.s.run, at = r.spots.stairs; r.place = 'stairs'; at.floor = Math.max(1, Math.min(r.best, floor)); at.room = 0; at.stuck = 0; at.held = 0; g.wall = 0; rest(g); }
/** Has another go at the floor that was too much. */
export function retry(g: Game) { const at = here(g.s); if (!at.stuck) return; at.floor = at.stuck; at.stuck = 0; at.room = 0; at.held = 0; g.s.run.stay = false; g.wall = 0; rest(g); }
/** A new room, with everybody well. */
export function rest(g: Game) { refresh(g); for (const c of g.cats) { c.down = false; c.hp = c.max; c.stun = c.shield = 0; } g.phase = 'walk'; g.t = 0; walk(g); }
export function swap(g: Game, id: HeroId, row: 0 | 1 | null): boolean {
  const s = g.s, t = teamOf(s), size = t.front.length + t.back.length, inside = t.front.includes(id) || t.back.includes(id);
  if (!joined(s.deep, id) || (row === null && size === 1)) return false;
  if (row !== null && ((!inside && size >= places(s.deep)) || (row ? t.back : t.front).filter(x => x !== id).length >= 3)) return false;
  t.front = t.front.filter(x => x !== id); t.back = t.back.filter(x => x !== id); if (row !== null) (row ? t.back : t.front).push(id);
  if (row === null) delete t.worn[id];
  rest(g); return true;
}
/** Puts something on, taking it off whoever had it. '' takes it off. */
export function wear(g: Game, id: HeroId, slot: 0 | 1, item: string) {
  const t = teamOf(g.s); if (item && (!g.s.gear[item] || itemOf(item)!.slot !== slot)) return;
  if (item) for (const c of CAT_IDS) { const w = t.worn[c]; if (w && w[slot] === item) w[slot] = ''; }
  const w: [string, string] = t.worn[id] ?? ['', '']; w[slot] = item; t.worn[id] = w; refresh(g);
}
export function sew(g: Game, id: string): boolean {
  const s = g.s, it = itemOf(id), L = s.gear[id]; if (!it || !L || L >= ITEM_MAX || !opened(s, 'sew')) return false;
  const cost = sewCost(it, L); if (s.buttons < cost) return false;
  s.buttons -= cost; s.sewn += cost; s.gear[id] = L + 1; refresh(g); return true;
}
export function pickTrick(g: Game, id: HeroId, which: 0 | 1, n: number) { const p: [number, number] = g.s.picks[id] ?? [0, 0]; p[which] = n; g.s.picks[id] = p; refresh(g); }
export function seat(g: Game, id: string): boolean {
  const s = g.s; if (s.camp.includes(id)) s.camp = s.camp.filter(x => x !== id); else if (standing(id, s.slept[id]) >= 2 && s.camp.length < seats(s.tree)) s.camp.push(id); else return false;
  refresh(g); return true;
}
export const dreamsLeft = (s: Save) => s.dreamt - spentOn(s.tree);
export const napWorth = (g: Game) => Math.floor(dreamsFor(g.s.run.best) * (1 + g.party.dreams));
export const canNap = (s: Save) => opened(s, 'nap') && s.run.best >= NAP_AT;
export const canDream = (s: Save, id: string) => { const n = nodeOf(id), L = s.tree[id] ?? 0; return L < n.max && (!n.after || s.ended) && (!n.needs || (s.tree[n.needs[0]] ?? 0) >= n.needs[1]) && dreamsLeft(s) >= nodeCost(n, L); };
export function dream(g: Game, id: string): boolean { if (!canDream(g.s, id)) return false; g.s.tree[id] = (g.s.tree[id] ?? 0) + 1; refresh(g); return true; }
/** Floors a new run may skip, and the levels that go with them, so that skipping never leaves anyone too weak. */
export const startFloor = (s: Save) => Math.max(1, Math.min(1 + 6 * (s.tree.short ?? 0), s.deep - 12));
export function nap(g: Game, odd: string | null = null): number {
  const s = g.s, got = canNap(s) ? napWorth(g) : 0; if (!canNap(s) && !s.run.odd) return 0;
  s.dreamt += got; s.naps++; const from = odd ? 1 : startFloor(s); s.run = freshRun(s.run.seed, from, odd);
  if (from > 1) s.run.kibble = kibbleAt(from) * 60;
  g.wall = 0; g.haste = g.might = 0; rest(g); return got;
}

// ---- time away
export type Report = { seconds: number; kibble: number; buttons: number; floors: number; rooms: number; finds: string[]; friends: string[]; levels: number };
const BLOCK = 12000; // twenty minutes, long enough to hold a few of the longest round trips (turn back, practise, try again)
/** What the party does in this many seconds. While it gets deeper, or is still falling back, every room is really played. Once it goes round in
 *  circles, each twenty minutes stand for the next twenty as well. More than that and a lucky win over somebody big would be missed too often. */
export function away(g: Game, seconds: number): Report {
  const s = g.s, r = s.run, watch = g.watch, gear = { ...s.gear }, pals = new Set(friends(s)), was = { kibble: r.earned, buttons: s.buttons, best: r.best, rooms: s.stats.rooms, levels: total(s) };
  g.watch = false; let left = Math.round(seconds * SECOND);
  while (left > 0) {
    const at = here(s), before = { earned: r.earned, kibble: r.kibble, buttons: s.buttons, rooms: s.stats.rooms, losses: s.stats.losses, slept: { ...s.slept }, top: Math.max(at.floor, at.stuck) }, n = Math.min(left, BLOCK), training = s.auto && s.tree.train;
    g.hopes = 0; for (let i = 0; i < n; i++) step(g); left -= n;
    const now = here(s); if (left < BLOCK || (!r.stay && Math.max(now.floor, now.stuck) > before.top) || Math.max(now.floor, now.stuck) < before.top - 2) continue;
    const k = 1, more = r.earned - before.earned;
    left -= k * BLOCK; r.time += k * BLOCK * DT; r.kibble = Math.min(MOST, r.kibble + more); r.earned = Math.min(MOST, r.earned + more); s.buttons = Math.min(MOST, s.buttons + (s.buttons - before.buttons) * k);
    s.stats.rooms += (s.stats.rooms - before.rooms) * k; s.stats.losses += (s.stats.losses - before.losses) * k;
    for (const id of Object.keys(s.slept)) { const d = (s.slept[id] - (before.slept[id] ?? 0)) * k; if (d) slept(g, id, d); }
    for (let lots = Math.floor(g.hopes * k + chance(s)); lots > 0; lots--) find(g);
    if (training) trainAll(g);
  }
  refresh(g); g.watch = watch;
  return { seconds, kibble: r.earned - was.kibble, buttons: s.buttons - was.buttons, floors: r.best - was.best, rooms: s.stats.rooms - was.rooms, levels: total(s) - was.levels,
    finds: Object.keys(s.gear).flatMap(id => (s.gear[id] > (gear[id] ?? 0) ? [id] : [])), friends: friends(s).filter(id => !pals.has(id)) };
}
const total = (s: Save) => CAT_IDS.reduce((n, id) => n + levelOf(s, id) - 1, 0);
/** The share of time away that counts. */
export const awayRate = (s: Save) => 0.6 + 0.1 * (s.tree.long ?? 0);
