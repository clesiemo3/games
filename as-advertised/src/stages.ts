// The forty stages and the endless road. A stage is a string of beats; each letter is one thing to deal with.
import { AHEAD } from './data.ts';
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
    F  the big finish    B  the boss
    New ideas, each met on its own first (the stage's `hint` says what to do)
    f  a horde with toys that go off when popped      N  one gate across the whole road, below zero until shot
    u  drawing pins on one side, a horde on the other, a good gate behind the pins      U  pins left, right, left
    n  tinkers behind a horde, handing out lids       W  three crates side by side: something has to break
    i  thieves with coins, who run away               X  two wrapped gates: shoot one open to see inside
    O  rollers that grow until shot                   T  a star for some soldiers, or more soldiers */
/** `popper` below 1 makes the crates with poppers easier to break. Whoever got no popper nearly always lost, so where that came down to a
    moment's fire more or less, the crate gives way sooner and the enemies are tougher instead. */
export type StageDef = { name: string; place: PlaceId; beats: string; weapons: WeaponId[]; hp: number; crowd: number; boss?: BossId; bossHp?: number; hint?: string; popper?: number };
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
  { name: 'Snail Mail', place: 'garden', beats: 'eGbyrzawbHtDlbF', weapons: ['rattle', 'fan'], hp: 6.56, crowd: 1.1 },
  { name: 'Gnome Man\'s Land', place: 'garden', beats: 'ecvskpaZHlcbHB', weapons: ['fan', 'pencil'], hp: 4.34, crowd: 1.15, boss: 'gnorbert', bossHp: 3500 },
  { name: 'Lights Out', place: 'attic', beats: 'GzckqxSaHptsvHF', weapons: ['rocket', 'rattle'], hp: 6.2, crowd: 1.15 },
  { name: 'Dust Up', place: 'attic', beats: 'ecrlsCbkoaMHmzHF', weapons: ['pencil', 'rocket'], hp: 5.61, crowd: 1.2 },
  { name: 'Something Borrowed', place: 'attic', beats: 'vGybxtwjaDHslpbHF', weapons: ['fan', 'rattle'], hp: 9.51, crowd: 1.25 },
  { name: 'Past Bedtime', place: 'attic', beats: 'GckzqaSxHCvsHbB', weapons: ['rattle', 'rocket'], hp: 5.32, crowd: 1.3, boss: 'tock', bossHp: 7400 },
  { name: 'Loose Floorboards', place: 'attic', beats: 'efGcrfZHtofHF', weapons: ['fan', 'pencil'], hp: 5.51, crowd: 1.2, hint: 'Pop the fizzing ones: they take friends along' },
  { name: 'Moonlit Lawn', place: 'garden', beats: 'vNchqsNDbfHlNHF', weapons: ['rocket', 'rattle'], hp: 7.7, crowd: 1.2, hint: 'No way round this gate. Shoot it up' },
  { name: 'Midnight Snack', place: 'kitchen', beats: 'eNCrkxfSwHbNcoHF', weapons: ['pencil', 'fan'], hp: 12.5, popper: 0.7, crowd: 1.25 },
  { name: 'Rewound', place: 'room', beats: 'GcNfapMzkCHftHB', weapons: ['rattle', 'rocket'], hp: 7.61, crowd: 1.25, boss: 'crank', bossHp: 11400 },
  { name: 'Shed Load', place: 'shed', beats: 'euchGuamHbuF', weapons: ['rattle', 'fan'], hp: 12.98, crowd: 1.2, hint: 'Drawing pins! Go round them' },
  { name: 'Tinker\'s Yard', place: 'shed', beats: 'yncGhnDsuCqnHF', weapons: ['pencil', 'rocket'], hp: 6.85, crowd: 1.2, hint: 'Tinkers hand out lids. Pop them first' },
  { name: 'Loose Screws', place: 'shed', beats: 'NUcfvnZHtCUbHF', weapons: ['fan', 'rattle'], hp: 6.05, popper: 0.75, crowd: 1.25 },
  { name: 'Potting Mix', place: 'shed', beats: 'euGcxnfkSoUHqbF', weapons: ['rocket', 'pencil'], hp: 12.2, crowd: 1.25 },
  { name: 'Hedge Fund', place: 'shed', beats: 'qncUrNwMHulsCfHF', weapons: ['fan', 'rocket'], hp: 7.14, crowd: 1.3 },
  { name: 'Watershed', place: 'shed', beats: 'GUcnqNafDHtuCHB', weapons: ['pencil', 'rattle'], hp: 5.25, crowd: 1.3, boss: 'can', bossHp: 8350 },
  { name: 'Splash Zone', place: 'bath', beats: 'eWhGrWDcHsWHF', weapons: ['rattle', 'pencil'], hp: 5.06, crowd: 1.25, hint: 'Three crates, no gap. Break one' },
  { name: 'Soap Opera', place: 'bath', beats: 'viczkWMnHlCiuHF', weapons: ['fan', 'rocket'], hp: 8.24, crowd: 1.25, hint: 'Catch the thieves before they are off' },
  { name: 'Rubber Ducking', place: 'bath', beats: 'eNWfxGcSHUqbCrHF', weapons: ['pencil', 'fan'], hp: 7.7, crowd: 1.3 },
  { name: 'Bubble Trouble', place: 'bath', beats: 'yhDCinvsSWHGobHF', weapons: ['rattle', 'rocket'], hp: 11.2, popper: 0.72, crowd: 1.3 },
  { name: 'Hair Raising', place: 'bath', beats: 'GucNfWkxUpHiCtnHF', weapons: ['rocket', 'fan'], hp: 7.37, crowd: 1.3 },
  { name: 'Admiral\'s Bath', place: 'bath', beats: 'eWcirNafUHDqCsHB', weapons: ['pencil', 'rattle'], hp: 5.48, crowd: 1.3, boss: 'quack', bossHp: 9100 },
  { name: 'Unwrapped', place: 'tree', beats: 'eXCkhUfnXcHbqHF', weapons: ['fan', 'pencil'], hp: 16.42, popper: 0.75, crowd: 1.7, hint: 'What is in the parcels? Shoot one and see' },
  { name: 'Snow Joke', place: 'tree', beats: 'vcOGhOXsZHWOCbHF', weapons: ['rattle', 'fan'], hp: 7.78, popper: 0.7, crowd: 1.3, hint: 'Snowballs grow. Shoot them while they are small' },
  { name: 'Some Assembly', place: 'tree', beats: 'NCnXUfkOSHiWxctHF', weapons: ['rocket', 'rattle'], hp: 8.35, popper: 0.7, crowd: 1.3 },
  { name: 'Tough Nut', place: 'tree', beats: 'GcXOqNafDHWuCnHB', weapons: ['pencil', 'fan'], hp: 6.16, crowd: 1.3, boss: 'crackle', bossHp: 10800 },
  { name: 'No Batteries', place: 'tree', beats: 'eTchXrTUsMHfTCbHF', weapons: ['rattle', 'pencil'], hp: 9.51, crowd: 1.3, hint: 'A star makes your popper better, for a price' },
  { name: 'Last Minute Rush', place: 'tree', beats: 'NrWTczXiDrHUaOCrHF', weapons: ['fan', 'rocket'], hp: 6.45, popper: 0.85, crowd: 1.35 },
  { name: 'The Night Before', place: 'tree', beats: 'GXcnOTfUSHNWxCsbHHF', weapons: ['pencil', 'rattle'], hp: 7.32, crowd: 1.35 },
  { name: 'Skip Ad', place: 'tree', beats: 'eTcXfNWnDHOqUaCsHB', weapons: ['rocket', 'fan'], hp: 5.9, crowd: 1.35, boss: 'advert', bossHp: 11800 },
];
export const PLACES: { id: PlaceId; name: string }[] = [
  { id: 'room', name: 'The Bedroom Rug' }, { id: 'kitchen', name: 'The Kitchen Counter' }, { id: 'garden', name: 'The Garden Path' }, { id: 'attic', name: 'The Attic at Night' },
  { id: 'shed', name: 'The Garden Shed' }, { id: 'bath', name: 'The Edge of the Bath' }, { id: 'tree', name: 'Under the Tree' },
];
/** How the stage list is divided up: the place that gives it its colour, a name, and its first and last stage from 0. */
export const CHAPTERS: { id: PlaceId; name: string; from: number; to: number }[] = [
  { id: 'room', name: 'The Bedroom Rug', from: 0, to: 3 }, { id: 'kitchen', name: 'The Kitchen Counter', from: 4, to: 7 }, { id: 'garden', name: 'The Garden Path', from: 8, to: 11 }, { id: 'attic', name: 'The Attic at Night', from: 12, to: 15 },
  { id: 'room', name: 'The Long Way Down', from: 16, to: 19 }, { id: 'shed', name: 'The Garden Shed', from: 20, to: 25 }, { id: 'bath', name: 'The Edge of the Bath', from: 26, to: 31 }, { id: 'tree', name: 'Under the Tree', from: 32, to: 39 },
];
export const OLD_END = 16; // the game once ended here; the first perks still open at this point

type Mood = { gift: number; hp: number; crowd: number; weapons: WeaponId[]; f: number; strength: number; r: Rng; popper?: number };
const PER_BEAT = 26; // metres from one beat to the next on the endless road, about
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
  const crate = (x: number, z: number, hits: number, reward: Extract<Item, { is: 'crate' }>['reward']) => out.push({ at: z, is: 'crate', x, hp: Math.max(4, Math.round(hits * m.hp * strength * (reward.kind === 'weapon' ? m.popper ?? 1 : 1))), reward });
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
    case 'f': { const n = Math.round(crowd * 1.5), deep = Math.ceil(n / 6) * 0.95; horde('walker', n, lane * 0.5, 5.3); for (let i = 0; i * 3 < deep; i++) foe('fuse', lane * 0.5 + (i % 2 ? 1 : -1) * (0.6 + r() * 0.8), at + 0.6 + i * 3); return at + deep + GAP * 0.5; } // soon followed: one bang can clear it from afar
    case 'N': row(at, [gate('add', -plus(0.6), plus(0.5)), 0, 4.9]); return at + GAP * 0.75;
    case 'u': out.push({ at, is: 'spill', x: 2.55 * side, half: 2.3, len: 11 }); horde('walker', Math.round(crowd * 0.7), -lane, 3.4, at + 3); row(at + 17, [gate('add', plus(1.8)), 3.3, 1.2], [gate('add', plus(0.7)), -2.4, 1.6]); return at + 17 + GAP * 0.7;
    case 'U': for (const i of [0, 1, 2]) { const s = i % 2 ? -side : side; out.push({ at: at + i * 14, is: 'spill', x: 2.3 * s, half: 2.6, len: 7 }); if (i) horde('runner', Math.round(crowd * 0.35), -2.4 * s, 3, at + i * 14 + 5); } return at + 35 + GAP * 0.6;
    case 'n': { const deep = horde('walker', Math.round(crowd * 1.15), lane * 0.5, 5.3); for (const x of [-1.3, 1.3]) foe('tinker', lane * 0.5 + x, at + deep + 1); return at + deep + GAP * 0.8; }
    case 'W': {
      const prizes: [number, Extract<Item, { is: 'crate' }>['reward']][] = [[12 + 34 * m.f, { kind: 'coins', v: 6 }], [22 + 62 * m.f, { kind: 'squad', v: plus(1.2) }], [26 + 74 * m.f, { kind: 'weapon', w: weapon() }]];
      for (const x of [-3.2, 0, 3.2]) crate(x, at, ...prizes.splice(Math.floor(r() * prizes.length), 1)[0]!);
      return at + GAP;
    }
    case 'i': foe('thief', -2, at); foe('thief', 2, at + 4); return at + 8 + horde('walker', Math.round(crowd * 0.8), lane, 4.4, at + 8) + GAP * 0.75;
    case 'X': { const good = r() < 0.5 ? gate('mul', 2) : gate('add', plus(2.2)), bad = r() < 0.4 || m.f < 0.3 ? gate('div', 2) : gate('add', -plus(0.9)); row(at, [{ ...good, wrap: 7 }, 2.75, 1.5], [{ ...bad, wrap: 7 }, -2.75, 1.5]); return at + GAP * 0.9; }
    case 'O': for (const [i, x] of [-3.1, 3.1, 0].entries()) foe('roller', x * side, at + i * 4.5); horde('walker', Math.round(crowd * 0.45), 0, 7.4, at + 14); return at + 14 + GAP * 0.85;
    case 'T': row(at, [{ op: 'star', v: 1, also: { op: 'add', v: -plus(0.8) } }, 2.7, 1.6], [gate('add', plus(1)), -2.7, 1.5]); return at + GAP * 0.8;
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
  const def = STAGES[index]!, r = rng(seed * 7919 + index * 104729), items: Item[] = [], gift = 1 + Math.min(index, 15) * 0.08 + Math.max(0, index - 15) * 0.02;
  let at = 34;
  [...def.beats].forEach((kind, i) => {
    const f = i / (def.beats.length - 1);
    if (kind === 'B') { items.push({ at: at + 20, is: 'boss', id: def.boss!, hp: def.bossHp! }); at += 24; return; }
    at = beat(kind, at, { hp: def.hp, crowd: def.crowd, weapons: def.weapons, f, strength: 1 + 2.2 * f * f, gift, r, popper: def.popper }, items);
  });
  items.sort((a, b) => a.at - b.at);
  return { items, length: at + 6, coins: 60 + index * 9 };
}

/** The endless road: harder with every step, a boss now and then, and a change of scenery every PLACE_LENGTH. */
export const PLACE_LENGTH = 450;
export const placeAt = (dist: number): PlaceId => PLACES[Math.floor(dist / PLACE_LENGTH) % PLACES.length]!.id;
/** `ahead` is the level of the Shortcut perk: that far down the road, with a little more than a run would have there. With the `bubbles` perk one floats by before each boss. */
export function buildEndless(ahead = 0, bubbles = 0): Course {
  const skip = ahead * AHEAD;
  let n = Math.round(skip / PER_BEAT), first = true;
  const rest = ['e', 'G', 'v', 'k', 'q', 'l', 'y', 'p', 'w', 't', 'D', 'S', 'Z', 'M'], fight = ['h', 'H', 'r', 'z', 's', 'x', 'b', 'o', 'j'];
  const laterRest = [...rest, 'N', 'u', 'W', 'X', 'T', 'N', 'X', 'W'], laterFight = [...fight, 'f', 'n', 'i', 'O', 'U', 'f', 'O']; // the newer ideas join in after a while
  const bosses: BossId[] = ['crank', 'wobble', 'gnorbert', 'tock', 'can', 'quack', 'crackle', 'advert'];
  const more = (from: number, r: Rng): Item[] => {
    const items: Item[] = [], i = n++, f = Math.min(1.6, i / 26), at = first ? skip + 34 : from + 22; first = false;
    const weapons: WeaponId[] = ['rattle', 'fan', 'rocket', 'pencil'];
    const mood: Mood = { gift: 1.5, hp: Math.min(1.9, 0.8 + i * 0.08), crowd: i < 3 ? 0.6 : 0.95, weapons, f, strength: (1 + 2.2 * Math.min(1, f) ** 2) * 1.05 ** Math.max(0, i - 12), r };
    if (i && i % 18 === 17) items.push(...(bubbles ? [{ at: at + 4, is: 'power', x: r() < 0.5 ? -2 : 2, power: 'double' } as Item] : []), { at: at + 16, is: 'boss', id: bosses[Math.floor(i / 18) % bosses.length]!, hp: 1300 * mood.strength / 3 * (1 + i / 45) });
    else {
      const pick = (list: string[]) => list[Math.floor(r() * list.length)]!;
      const kind = i === 0 ? 'e' : i === 1 ? 'h' : i % 6 === 2 ? 'c' : i % 6 === 5 ? (r() < 0.5 ? 'C' : 'a') : i % 2 ? pick(i > 14 ? laterFight : fight) : pick(i > 14 ? laterRest : rest);
      beat(kind, at, mood, items);
    }
    return items.sort((a, b) => a.at - b.at);
  };
  return { items: [], length: Infinity, coins: 0, start: [4, 40, 80, 115, 150, 200][ahead] ?? 200, from: skip, ahead, more };
}
