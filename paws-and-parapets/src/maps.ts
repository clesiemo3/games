// The twelve maps. Map space is 400 wide and 520 tall; the cardboard keep stands at the end of every path.
import { FOES, LEVELS } from './data.ts';
import type { FoeId } from './data.ts';
export const W = 400, H = 520;
/** What a cushion does for the hero on it. */
export type SpotKind = 'plain' | 'perch' | 'sun' | 'catnip' | 'dim';
export const SPOT_INFO: Record<SpotKind, { name: string; text: string }> = {
  plain: { name: 'Cushion', text: '' },
  perch: { name: 'Cat tree', text: 'High up: reaches 25% further.' },
  sun: { name: 'Sunbeam', text: 'Warm and lively: attacks 25% faster.' },
  catnip: { name: 'Catnip patch', text: 'Attacks here hit 35% harder.' },
  dim: { name: 'Dim corner', text: 'Dark: reaches 25% less far.' },
};
export type GameMap = {
  id: number; region: number; name: string; idea: string; intro: string; coins: number; hp: number;
  ways: [number, number][][]; spots: [number, number][]; kinds?: Partial<Record<number, SpotKind>>;
  /** Stretches of a path, in map units from its start, where nothing can be seen or hit. */
  tunnel?: [number, number]; sprinkler?: { x: number; y: number; r: number }; waves: string[];
};
export const REGIONS = [
  { name: 'The Sunny House', blurb: 'Rugs, sunbeams and one very loud cupboard.' },
  { name: 'The Wild Backyard', blurb: 'Past the cat flap, where the rules are different.' },
  { name: 'The Midnight Rooftops', blurb: 'Quiet tiles, a big moon and somebody barking.' },
];
/* Waves: a letter and a number is a group, a space means "then", a plus means "at the same time". */
export const LETTER: Record<string, FoeId> = { c: 'cucumber', d: 'dust', l: 'laser', v: 'vacuum', p: 'spray', s: 'squirrel', b: 'pigeon', x: 'box', n: 'cone', W: 'winston', B: 'buster', U: 'umbreon' };
export const MAPS: GameMap[] = [
  { id: 1, region: 0, name: 'The Long Rug', idea: 'Your first watch', intro: 'Something green is coming down the hall. Guard the treats!', coins: 190, hp: 1.25,
    ways: [[[-20,80],[150,75],[300,95],[330,170],[250,225],[100,225],[60,300],[130,360],[290,350],[330,420],[200,462]]],
    spots: [[248,394],[144,282],[248,162],[104,34],[232,34],[96,394],[136,138],[200,306],[31,224],[369,101]],
    waves: ['c5', 'c8', 'd12', 'c6+d8', 'c12', 'd14 c8', 'c14+d16'] },
  { id: 2, region: 0, name: 'Kitchen Tiles', idea: 'Cat trees reach further', intro: 'High places see further. Every cat knows this.', coins: 200, hp: 1.5,
    ways: [[[90,-20],[90,90],[190,140],[310,100],[345,190],[240,245],[80,240],[55,340],[150,400],[270,350],[335,410],[300,465]]],
    spots: [[264,170],[120,314],[240,410],[136,170],[240,290],[128,50],[200,202],[208,90],[359,355],[369,89],[184,322]], kinds: { 0: 'perch', 4: 'perch' },
    waves: ['c6', 'l3 c5', 'd16', 'l7', 'c10+l4', 'd18+c6', 'l10 c8', 'c14+d14+l6'] },
  { id: 3, region: 0, name: 'Living Room Loop', idea: 'Sunbeams speed heroes up', intro: 'The vacuum is awake. Small hits will not dent it.', coins: 220, hp: 1.4,
    ways: [[[420,70],[280,70],[230,150],[120,120],[50,190],[110,270],[250,240],[340,290],[310,380],[180,370],[90,400],[85,462]]],
    spots: [[136,202],[256,314],[128,330],[210,88],[240,194],[336,114],[168,434],[192,298],[366,392],[50,108],[31,268]], kinds: { 1: 'sun', 4: 'sun' },
    waves: ['c7', 'v2', 'd16+c5', 'v3+c6', 'l9', 'v4 d16', 'c14+l6', 'v6+d20', 'v5+c10+l6'] },
  { id: 4, region: 0, name: 'Winston at the Door', idea: 'A visitor with a beard', intro: 'Winston heard the treat tin. Winston always hears the treat tin.', coins: 230, hp: 1.65,
    ways: [[[-20,150],[80,150],[130,70],[240,70],[270,170],[190,240],[70,250],[60,350],[180,370],[240,290],[340,290],[345,400],[200,462]]],
    spots: [[136,306],[288,362],[283,234],[184,114],[72,194],[187,281],[64,79],[234,388],[144,194],[214,168],[48,394]], kinds: { 2: 'perch', 5: 'sun' },
    waves: ['c8', 'd18', 'p1+c7', 'v3+l5', 'p2+d18', 'c14+p2', 'v5+p2', 'l12+c8', 'v5+d24+p2', 'W1+c10'] },
  { id: 5, region: 1, name: 'Garden Gate', idea: 'Two ways in', intro: 'Two gates, one keep, and a squirrel you cannot quite see.', coins: 270, hp: 1.1,
    ways: [[[-20,70],[90,80],[130,170],[60,260],[110,350],[200,390],[200,462]], [[420,70],[310,80],[270,170],[340,260],[290,350],[200,390],[200,462]]],
    spots: [[136,410],[264,410],[72,130],[328,130],[288,274],[112,274],[200,338],[192,170],[52,358],[348,358],[80,34],[320,34]],
    waves: ['c10', 's4+c6', 'd24', 's6 v2', 'c14+l6', 's10+d16', 'v6+p2', 's8+c12', 'l14 v4', 's12+v5+p2+d20'] },
  { id: 6, region: 1, name: 'Sprinkler Lawn', idea: 'The sprinkler soaks and slows', intro: 'Wet things walk slowly. Pigeons do not walk at all.', coins: 260, hp: 1.4,
    ways: [[[420,110],[320,120],[290,60],[120,60],[60,140],[150,210],[320,210],[340,300],[210,320],[70,320],[70,420],[200,440],[320,462]]],
    spots: [[264,266],[136,362],[144,138],[274,143],[160,258],[264,394],[362,183],[351,56],[176,482],[200,370],[31,74],[48,458]], kinds: { 2: 'perch', 5: 'sun' }, sprinkler: { x: 360, y: 255, r: 68 },
    waves: ['c10', 'b5', 'd20+c6', 'b8+l5', 's8+v2', 'b10+c10', 'v6+p2', 'b12+s8', 'd34+p3', 'b14+v5+c10'] },
  { id: 7, region: 1, name: 'Molehill Tunnel', idea: 'A tunnel hides them', intro: 'They go in here, they come out there. In between, have a snack.', coins: 270, hp: 1.4,
    ways: [[[200,-20],[200,70],[80,110],[70,210],[200,220],[330,200],[345,310],[220,320],[90,330],[70,420],[200,462]]],
    spots: [[272,266],[144,170],[144,394],[160,274],[144,42],[96,282],[31,95],[264,162],[240,362],[368,162],[368,356],[31,448]], kinds: { 1: 'perch', 7: 'sun' }, tunnel: [560, 730],
    waves: ['c10', 'x3', 'b8+c6', 'x4+s6', 'v5+l6', 'x6+p2', 's12+b8', 'x5+v4', 'l16+d24', 'b14+p3+c8', 'x8+v6+s8'] },
  { id: 8, region: 1, name: 'Buster at the Barbecue', idea: 'Somebody smelled sausages', intro: 'Buster is on the way, and Buster is hungry.', coins: 280, hp: 1.4,
    ways: [[[-20,60],[330,65],[345,150],[230,165],[60,170],[55,270],[180,275],[340,265],[345,370],[210,365],[70,375],[85,462]]],
    spots: [[280,322],[272,106],[128,226],[144,106],[168,322],[240,218],[72,330],[208,122],[40,130],[328,218],[152,410],[248,410]], kinds: { 2: 'sun', 5: 'perch', 0: 'sun' },
    waves: ['c12', 's8+d16', 'v5+l8', 'b12', 'x6+c8', 'v6+p3', 's14+l8', 'b14+x4', 'W1+d30', 'v8+p3+s8', 'x8+b12', 'B1+c14+l8'] },
  { id: 9, region: 2, name: 'Chimney Row', idea: 'Dim corners see less', intro: 'It is dark up here, and the cone does not care for magic.', coins: 290, hp: 1.4,
    ways: [[[420,60],[230,60],[210,150],[340,160],[340,250],[200,240],[60,150],[50,290],[160,330],[330,340],[330,430],[200,462]]],
    spots: [[272,210],[110,236],[264,378],[280,98],[200,290],[155,138],[336,298],[208,194],[352,114],[96,362],[288,490],[32,114]], kinds: { 0: 'dim', 1: 'perch', 4: 'dim', 5: 'dim' },
    waves: ['c12', 'n5', 'b10+d16', 'n8+l6', 'v6+s8', 'n8+p3', 'x7+b8', 'n12+c10', 's14+l10', 'v8+n6', 'b16+x5', 'n14+v6+p3'] },
  { id: 10, region: 2, name: 'Twin Skylights', idea: 'Two winding ways at once', intro: 'Twice the roof, twice the trouble. Watch both sides.', coins: 330, hp: 0.8,
    ways: [[[70,-20],[70,100],[170,170],[70,250],[70,350],[190,400],[200,462]], [[330,-20],[330,100],[230,170],[330,260],[330,360],[210,400],[200,462]]],
    spots: [[312,186],[96,170],[272,426],[128,426],[104,298],[296,306],[199,214],[200,354],[288,58],[112,50],[200,130],[40,390],[362,394]], kinds: { 6: 'perch', 7: 'sun', 4: 'dim', 5: 'dim' },
    waves: ['c14', 'b10+d16', 'n8+s6', 'v7+l8', 'x8', 'n10+p4', 'b16+c12', 'v8+s12', 'x8+l14', 'n14+b10', 'W1+v6+p2', 'n12+x6+s12'] },
  { id: 11, region: 2, name: 'Catnip Greenhouse', idea: 'Catnip makes heroes stronger', intro: 'Somebody grows catnip on the roof. Nobody asks who.', coins: 300, hp: 1.4,
    ways: [[[-20,250],[70,240],[80,90],[200,60],[330,90],[330,210],[200,200],[170,290],[310,310],[340,400],[200,390],[70,370],[70,462]]],
    spots: [[248,258],[264,354],[280,138],[120,226],[161,333],[152,114],[100,292],[144,426],[328,258],[40,322],[312,34],[262,446]], kinds: { 0: 'catnip', 5: 'catnip', 4: 'perch', 2: 'dim' }, tunnel: [330, 440],
    waves: ['c14', 'n8+d16', 's12+l8', 'v8+p3', 'b16+x4', 'n12+c10', 'x8+s8', 'v10+l10', 'b18+p4', 'n14+x6', 'W1+B1', 's16+v8+n8'] },
  { id: 12, region: 2, name: 'The Great Treat Heist', idea: 'All three dogs', intro: 'Winston, Buster and Umbreon have a plan. It is not a good plan, but they have one.', coins: 360, hp: 1,
    ways: [[[-20,70],[120,70],[190,140],[60,190],[60,290],[190,280],[200,370],[200,462]], [[420,70],[280,70],[215,150],[340,190],[340,290],[210,290],[200,370],[200,462]]],
    spots: [[152,346],[272,242],[248,362],[104,122],[128,234],[296,114],[204,65],[200,226],[352,130],[136,410],[48,130],[360,340],[40,340]], kinds: { 7: 'catnip', 6: 'perch', 1: 'sun', 4: 'dim' },
    waves: ['c16', 'd30+l8', 's12+n6', 'b16+c10', 'v9+p3', 'x9+l8', 'W1+n8', 's16+b12', 'v10+n10', 'B1+d40', 'x10+p4+s10', 'b20+l16', 'v10+n12+p4', 'U1+c12 W1+B1'] },
];
export type Spawn = { t: number; foe: FoeId; way: number };
/** Turns "c5+d8 l3" into a list of who appears when. Groups alternate between ways in, and big groups arrive a little closer together. */
export function readWave(text: string, ways: number): Spawn[] {
  const out: Spawn[] = []; let start = 0, turn = 0;
  for (const part of text.split(' ')) {
    let end = start;
    part.split('+').forEach((g, k) => {
      const foe = LETTER[g[0]], n = Number(g.slice(1)), gap = FOES[foe].gap * (n > 10 ? 0.8 : 1);
      for (let i = 0; i < n; i++) { const t = start + k * 0.7 + i * gap; out.push({ t, foe, way: turn++ % ways }); end = Math.max(end, t); }
    });
    start = end + 2;
  }
  return out.sort((a, b) => a.t - b.t);
}
/** Endless mode: always the same waves for the same number, a little more each time. */
export function endlessWave(n: number): string {
  const kinds = 'cdlvpsbxn', cost: Record<string, number> = { c: 1, d: 0.35, l: 1, v: 3, p: 2.6, s: 1.4, b: 1.3, x: 2.8, n: 2.2 };
  let budget = 9 + n * 1.7; const a = kinds[(n * 5 + 1) % 9], b = kinds[(n * 7 + 3) % 9], c = kinds[(n * 2 + 5) % 9];
  const parts: string[] = [];
  if (n % 5 === 4) { parts.push(`${'WBU'[Math.floor(n / 5) % 3]}1`); budget *= 0.55; }
  for (const [k, share] of [[a, 0.5], [b, 0.3], [c, 0.2]] as const) parts.push(k + Math.min(k === 'd' ? 60 : k === 'p' ? 5 : 26, Math.max(1, Math.round(budget * share / cost[k]))));
  return [...new Set(parts)].join('+');
}
const WEIGHT: Record<string, number> = { c: 1, d: 0.35, l: 1.1, v: 2.4, p: 2.4, s: 1.4, b: 1.4, x: 2.4, n: 2 };
/** Harder levels mix one more kind of enemy into every wave after the first: something this map knows, but this wave does not have. */
function mixed(m: GameMap, n: number, text: string, level: number): string {
  const { extra } = LEVELS[level]; if (!extra || !n || !text) return text;
  const all = Object.keys(WEIGHT).filter(k => FOES[LETTER[k]].from <= m.id), fresh = all.filter(k => !text.includes(k)), pool = fresh.length ? fresh : all, k = pool[(n * 5 + m.id + level * 3) % pool.length];
  return `${text}+${k}${Math.max(1, Math.round((2 + n * 0.45) * extra / WEIGHT[k]))}`;
}
export const waveText = (m: GameMap, n: number, endless: boolean, level = 1) => mixed(m, n, n < m.waves.length ? m.waves[n] : endless ? endlessWave(n) : '', level);
