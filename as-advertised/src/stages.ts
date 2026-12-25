// The sixteen stages and the endless road. A stage is a string of beats; each letter is one thing to deal with.
import type { BossId, EnemyId, PlaceId, PowerId, WeaponId } from './data.ts';
import type { Course, Gate, Item, Placed } from './sim.ts';
import { rng } from './rng.ts';
import type { Rng } from './rng.ts';

/*  Gates. Wide and side by side only in the first stages; later ones are narrow, with open road around them.
    g  plain: a bigger + and a smaller +       m  x2 or a flat +: which is more?
    e  a narrow big + at the edge, a wide small one opposite
    G  a - gate you can shoot up into a big +, or a small sure +
    v  a big + that sinks as it comes unless you shoot it, or a steady one
    k  trades: more soldiers but slower fire, or faster fire for a few soldiers
    q  a big + right behind a crate, or a small free one           l  a x2 sliding from side to side, or a steady +
    y  a big + at the edge, with a weapon crate soon after on the far side
    p  fire rate or damage                     w  spread, which costs damage, or fire rate
    t  a wide bad gate to slip past, a narrow good one, and a horde behind it
    Powers, each a bubble opposite a gate, with a horde close behind
    D  double fire   S  shield   Z  freeze   M  coin rush
    Fights
    h  horde in one lane    H  horde across the road    r  runners    z  zigzaggers    s  armoured line
    b  a big one with escorts    x  splitters    j  jack-in-the-boxes    o  a horde around an exploding barrel
    c  weapon crate in one lane, horde in the other: the heart of the ads
    C  two weapon crates, time for one         a  a box of soldiers or a horde
    F  the big finish    B  the boss */
export type StageDef = { name: string; place: PlaceId; beats: string; weapons: WeaponId[]; hp: number; crowd: number; boss?: BossId; bossHp?: number; hint?: string };
export const STAGES: StageDef[] = [
  { name: 'Rug Runner', place: 'room', beats: 'ghgchmF', weapons: ['rattle'], hp: 0.88, crowd: 0.6 },
  { name: 'Block Party', place: 'room', beats: 'gGhcmHaF', weapons: ['fan'], hp: 1.02, crowd: 0.75 },
  { name: 'Under the Bed', place: 'room', beats: 'ekcrmDojbHF', weapons: ['rocket', 'fan'], hp: 1.26, crowd: 0.85 },
  { name: 'Fully Wound', place: 'room', beats: 'ehcGjakpHB', weapons: ['rattle', 'fan'], hp: 1.15, crowd: 0.9, boss: 'crank', bossHp: 2200 },
  { name: 'Counter Offer', place: 'kitchen', beats: 'exckHlthmF', weapons: ['rocket', 'rattle'], hp: 2.23, crowd: 0.95 },
  { name: 'Jelly Roll', place: 'kitchen', beats: 'GcrqxCvbDmHF', weapons: ['pencil', 'fan'], hp: 1.9, crowd: 1 },
  { name: 'Best Before', place: 'kitchen', beats: 'eGhSkxowaHlbF', weapons: ['rattle', 'rocket'], hp: 3.44, crowd: 1 },
  { name: 'Dessert Course', place: 'kitchen', beats: 'ycGxapZbHkcHB', weapons: ['fan', 'rocket'], hp: 3.43, crowd: 1.05, boss: 'wobble', bossHp: 2950 },
  { name: 'Garden Path', place: 'garden', beats: 'ezcvsaMtpHlF', weapons: ['pencil', 'rattle'], hp: 3.1, crowd: 1.05 },
  { name: 'Weed Killers', place: 'garden', beats: 'GcskoqCzbvpHSsF', weapons: ['rocket', 'pencil'], hp: 4.13, crowd: 1.1 },
  { name: 'Snail Mail', place: 'garden', beats: 'eGbyrzawbHtDlbF', weapons: ['rattle', 'fan'], hp: 6.27, crowd: 1.1 },
  { name: 'Gnome Man\'s Land', place: 'garden', beats: 'ecvskpaZHlcbHB', weapons: ['fan', 'pencil'], hp: 4.34, crowd: 1.15, boss: 'gnorbert', bossHp: 3500 },
  { name: 'Lights Out', place: 'attic', beats: 'GzckqxSaHptsvHF', weapons: ['rocket', 'rattle'], hp: 6.2, crowd: 1.15 },
  { name: 'Dust Up', place: 'attic', beats: 'ecrlsCbkoaMHmzHF', weapons: ['pencil', 'rocket'], hp: 5.5, crowd: 1.2 },
  { name: 'Something Borrowed', place: 'attic', beats: 'vGybxtwjaDHslpbHF', weapons: ['fan', 'rattle'], hp: 10.3, crowd: 1.25 },
  { name: 'Past Bedtime', place: 'attic', beats: 'GckzqaSxHCvsHbB', weapons: ['rattle', 'rocket'], hp: 5.76, crowd: 1.3, boss: 'tock', bossHp: 8000 },
];
export const PLACES: { id: PlaceId; name: string }[] = [
  { id: 'room', name: 'The Bedroom Rug' }, { id: 'kitchen', name: 'The Kitchen Counter' }, { id: 'garden', name: 'The Garden Path' }, { id: 'attic', name: 'The Attic at Night' },
];

type Mood = { gift: number; hp: number; crowd: number; weapons: WeaponId[]; f: number; strength: number; r: Rng };
const GAP = 30; // road between beats, about four seconds
const gate = (op: Gate['op'], v: number, cap?: number): Gate => (cap === undefined ? { op, v } : { op, v, cap });

/** Lays one beat on the road and returns the distance where the next may start. */
function beat(kind: string, at: number, m: Mood, out: Item[]): number {
  const { r, strength } = m, side = r() < 0.5 ? -1 : 1, lane = 2.5 * side;
  /** Gates in one row, each as [gate, middle, half its width]; `side` flips the whole row. */
  const row = (z: number, ...list: [Gate, number, number][]) => out.push({ at: z, is: 'gates', gates: list.map(([g, x, half]): Placed => ({ ...g, x: x * side, half })) });
  const pair = (a: Gate, b: Gate) => row(at, [a, 2.45, 2.3], [b, -2.45, 2.3]);
  /** The first is the narrow prize, the second an easier one. Open road is left between and beside them. */
  const prize = (a: Gate, b: Gate) => row(at, [a, 2.7 + r() * 0.7, 1.2], [b, -2.2 - r() * 0.7, 1.75]);
  const trade = (op: Gate['op'], v: number, cost: Gate['op'], much: number): Gate => ({ op, v, also: { op: cost, v: -much } });
  const power = (id: PowerId) => { out.push({ at, is: 'power', x: 3.5 * side, power: id }); row(at, [gate('add', plus(1.1)), -2.6, 1.35]); return at + 13 + horde('walker', Math.round(crowd * 1.25), 0, 7.4, at + 13) + GAP * 0.55; };
  const foe = (kind: EnemyId, x: number, z: number, hp = 1) => out.push({ at: z, is: 'foe', kind, x, hp: hp * m.hp * strength });
  const crowd = Math.max(3, Math.round(m.crowd * (5 + 52 * m.f)));
  /** A block of enemies, a little untidy, `wide` units across. */
  const horde = (kind: EnemyId, n: number, x: number, wide: number, z = at, hp = 1) => {
    const across = Math.max(1, Math.floor(wide / 0.85)), rows = Math.ceil(n / across);
    for (let i = 0; i < n; i++) { const row = Math.floor(i / across), inRow = row === rows - 1 ? n - row * across : across; foe(kind, x + ((i % across) - (inRow - 1) / 2) * 0.85 + (r() - 0.5) * 0.3, z + row * 0.95 + (r() - 0.5) * 0.4, hp); }
    return rows * 0.95;
  };
  const crate = (x: number, z: number, hits: number, reward: Extract<Item, { is: 'crate' }>['reward']) => out.push({ at: z, is: 'crate', x, hp: Math.max(4, Math.round(hits * m.hp * strength)), reward });
  const weapon = () => m.weapons[Math.floor(r() * m.weapons.length)]!;
  const plus = (share: number) => Math.max(1, Math.round((3 + 13 * m.f) * share * m.gift));
  switch (kind) {
    case 'g': pair(gate('add', plus(1.2)), gate('add', plus(0.5))); return at + GAP * 0.7;
    case 'e': prize(gate('add', plus(1.5)), gate('add', plus(0.7))); return at + GAP * 0.7;
    case 'G': prize(gate('add', -plus(1), plus(2)), gate('add', plus(0.7))); return at + GAP;
    case 'v': prize({ ...gate('add', plus(2.4), plus(2.4)), sink: plus(2.4) / 4.6 }, gate('add', plus(1))); return at + GAP;
    case 'm': pair(gate('mul', 2), gate('add', plus(1.6))); return at + GAP * 0.8;
    case 'l': row(at, [{ ...gate('mul', 2), slide: 1.5 }, 2.1, 1.25], [gate('add', plus(1.4)), -3.1, 1.3]); return at + GAP * 0.8;
    case 'k': row(at, [trade('add', plus(2.3), 'rate', 15), 2.6, 1.7], [trade('rate', 30, 'add', plus(0.4)), -2.6, 1.7]); return at + GAP * 0.8;
    case 'q': crate(lane * 1.12, at - 7, 20 + 62 * m.f, { kind: 'coins', v: 4 }); row(at, [gate('add', plus(2.2)), 2.8, 1.25], [gate('add', plus(0.8)), -2.5, 1.6]); return at + GAP * 0.8;
    case 'y': row(at, [gate('add', plus(1.9)), 3.5, 1.15], [gate('add', plus(0.8)), -1.6, 1.6]); crate(-3.2 * side, at + 13, 14 + 50 * m.f, { kind: 'weapon', w: weapon() }); return at + 13 + GAP * 0.7;
    case 'p': prize(gate('rate', 10, 45), gate('dmg', 20)); return at + GAP;
    case 'w': row(at, [trade('spread', 1, 'dmg', 10), 2.6, 1.4], [gate('rate', 25), -2.9, 1.3]); return at + GAP * 0.8;
    case 't': row(at, [r() < 0.5 ? gate('div', 2) : gate('add', -plus(1.6)), 0.9, 2.5], [gate('add', plus(0.9)), -3.4, 1.2]); return at + 9 + horde('walker', Math.round(crowd * 0.8), -lane, 3.6, at + 9) + GAP * 0.6;
    case 'D': return power('double');
    case 'S': return power('shield');
    case 'Z': return power('freeze');
    case 'M': return power('coins');
    case 'h': return at + horde('walker', crowd, lane, 3.8) + GAP * 0.75;
    case 'H': return at + horde('walker', Math.round(crowd * 1.35), 0, 8.6) + GAP * 0.8;
    case 'r': return at + horde('runner', Math.round(crowd * 0.9), lane, 3.4) + GAP * 0.75;
    case 'z': return at + horde('zig', Math.round(crowd * 0.9), 0, 5) + GAP * 0.8;
    case 's': horde('shield', Math.ceil(crowd * 0.35), lane * 0.6, 5.2); return at + 3 + horde('walker', Math.round(crowd * 0.6), lane * 0.6, 5.2, at + 3) + GAP * 0.8;
    case 'x': return at + horde('splitter', Math.max(2, Math.round(crowd * 0.4)), lane * 0.7, 4.4) + GAP * 0.85;
    case 'b': foe('brute', lane * 0.7, at + 1, 0.7 + m.f * 1.3); horde('walker', Math.round(crowd * 0.5), -lane * 0.8, 3, at); return at + GAP;
    case 'j': foe('jack', -3.3, at); foe('jack', 3.3, at + 6); return at + 6 + GAP * 0.8;
    case 'o': crate(lane * 0.5, at, 9 + 22 * m.f, { kind: 'boom' }); return at + horde('walker', Math.round(crowd * 1.2), lane * 0.5, 5.5, at + 1.6) + GAP * 0.8;
    case 'c': crate(lane, at, 26 + 80 * m.f, { kind: 'weapon', w: weapon() }); horde('walker', Math.round(crowd * 0.85), -lane, 3.4, at + 2); return at + GAP * 1.05;
    case 'C': crate(-2.6, at, 30 + 90 * m.f, { kind: 'weapon', w: m.weapons[0]! }); crate(2.6, at, 30 + 90 * m.f, { kind: 'weapon', w: m.weapons[1] ?? m.weapons[0]! }); return at + GAP;
    case 'a': crate(lane, at, 24 + 70 * m.f, { kind: 'squad', v: plus(1.3) }); horde('runner', Math.round(crowd * 0.6), -lane, 3.4, at + 12); return at + GAP;
    case 'F': {
      let z = at + 4;
      z += horde('walker', Math.round(crowd * 1.5), 0, 8.6, z) + 9;
      foe('brute', side * 2.2, z, 1 + m.f);
      z += horde('runner', Math.round(crowd * 0.7), -side * 2, 4, z + 2) + 10;
      return z;
    }
  }
  return at;
}

/** Builds a stage. Sides and small offsets come from the seed; the beats never change. */
export function buildStage(index: number, seed = 1): Course {
  const def = STAGES[index]!, r = rng(seed * 7919 + index * 104729), items: Item[] = [];
  let at = 34;
  [...def.beats].forEach((kind, i) => {
    const f = i / (def.beats.length - 1);
    if (kind === 'B') { items.push({ at: at + 20, is: 'boss', id: def.boss!, hp: def.bossHp! }); at += 24; return; }
    at = beat(kind, at, { hp: def.hp, crowd: def.crowd, weapons: def.weapons, f, strength: 1 + 2.2 * f * f, gift: 1 + index * 0.08, r }, items);
  });
  items.sort((a, b) => a.at - b.at);
  return { items, length: at + 6, coins: 60 + index * 9 };
}

/** The endless road: harder with every step, a boss now and then, and a change of scenery every PLACE_LENGTH. */
export const PLACE_LENGTH = 450;
export const placeAt = (dist: number): PlaceId => PLACES[Math.floor(dist / PLACE_LENGTH) % PLACES.length]!.id;
export function buildEndless(): Course {
  let n = 0;
  const rest = ['e', 'G', 'v', 'k', 'q', 'l', 'y', 'p', 'w', 't', 'D', 'S', 'Z', 'M'], fight = ['h', 'H', 'r', 'z', 's', 'x', 'b', 'o', 'j'];
  const bosses: BossId[] = ['crank', 'wobble', 'gnorbert', 'tock'];
  const more = (from: number, r: Rng): Item[] => {
    const items: Item[] = [], i = n++, f = Math.min(1.6, i / 26), at = Math.max(34, from + (from ? 22 : 0));
    const weapons: WeaponId[] = ['rattle', 'fan', 'rocket', 'pencil'];
    const mood: Mood = { gift: 1.5, hp: Math.min(1.9, 0.8 + i * 0.08), crowd: i < 3 ? 0.6 : 0.95, weapons, f, strength: (1 + 2.2 * Math.min(1, f) ** 2) * 1.05 ** Math.max(0, i - 12), r };
    if (i && i % 18 === 17) items.push({ at: at + 16, is: 'boss', id: bosses[Math.floor(i / 18) % 4]!, hp: 1500 * mood.strength / 3 * (1 + i / 18) });
    else {
      const pick = (list: string[]) => list[Math.floor(r() * list.length)]!;
      const kind = i === 0 ? 'e' : i === 1 ? 'h' : i % 6 === 2 ? 'c' : i % 6 === 5 ? (r() < 0.5 ? 'C' : 'a') : i % 2 ? pick(fight) : pick(rest);
      beat(kind, at, mood, items);
    }
    return items.sort((a, b) => a.at - b.at);
  };
  return { items: [], length: Infinity, coins: 0, start: 4, more };
}
