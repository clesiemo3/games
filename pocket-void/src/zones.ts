// The parts a big map is put together from. Each is 14 by 15, has something large to know it by, and nooks where a wanted thing can hide.
// Positions are from its middle; -z is away from the player. A zone may come out mirrored.
import { Layout, type Floor, type Zone } from './layout.ts';
import { COVERS } from './kinds.ts';

export const CELL_W = 14, CELL_D = 15;
type Part = {
  name: string; big?: [id: string, x: number, z: number, yaw?: number][]; nooks: [number, number][];
  floors?: [look: Floor['look'], x: number, z: number, w: number, d: number, round?: boolean][]; ice?: [number, number, number][];
  packs: [id: string, groups: number, each: number][]; few?: [id: string, n: number][];
};
export const PARTS: Record<string, Part> = {
  // ---- Walled garden
  pond: { name: 'The duck pond', floors: [['water', 0, -1, 10.4, 8, true]], big: [['reeds', -4.6, -4], ['reeds', -3.4, -4.8], ['reeds', 4.6, -4], ['reeds', 3.4, -4.8], ['reeds', 5.6, 1]], nooks: [[0, -2.5], [-2.2, 0.6], [2.3, -0.6], [-4.4, -5.6], [4.5, -5.7]], packs: [['daisy', 2, 5], ['radish', 1, 4]], few: [['mushroom', 2]] },
  shed: { name: 'The potting shed', big: [['shed', -3, -2.4], ['flowerpot', 0, -3.4], ['flowerpot', 1.2, -4.2], ['flowerpot', -5.8, 1.6], ['barrow', 3.6, 1]], nooks: [[-3, -4.9], [5.6, -5.7], [-5.7, 3.4]], packs: [['daisy', 1, 6], ['acorn', 2, 5]], few: [['flowerpot', 3]] },
  orchard: { name: 'The orchard', floors: [['grass', 0, -1, 13, 13, true]], big: [['oak', -3.8, -3.2], ['oak', 3.8, -3.2], ['oak', 0, 2.2]], nooks: [[-3.8, -5.95], [3.8, -5.95], [0.2, -0.6]], packs: [['acorn', 3, 6], ['apple', 2, 4]], few: [['mushroom', 2]] },
  veg: { name: 'The vegetable patch', floors: [['soil', 0, -4, 12, 2.2], ['soil', 0, -0.6, 12, 2.2], ['soil', 0, 2.8, 12, 2.2]], big: [['pumpkin', -4, -4], ['pumpkin', -1.4, -4], ['pumpkin', 1.4, -4], ['pumpkin', 4, -4]], nooks: [[-5.4, -6], [5.4, -6], [0, -5.9], [5.6, 4.9]], packs: [['radish', 4, 6]], few: [['flowerpot', 2]] },
  roses: { name: 'The rose walk', floors: [['stone', 0, 0, 4, 14]], big: [['rosebush', -4.8, -5], ['rosebush', -4.8, -1.4], ['rosebush', -4.8, 2.2], ['rosebush', 4.8, -5], ['rosebush', 4.8, -1.4], ['rosebush', 4.8, 2.2]], nooks: [[-4.8, -3.2], [4.8, 0.4], [4.8, -3.2]], packs: [['daisy', 3, 5]], few: [['flowerpot', 3]] },
  hives: { name: 'The bee garden', big: [['beehive', -4, -3.6], ['beehive', 0, -4.4], ['beehive', 4, -3.6]], nooks: [[-4, -5.6], [4, -5.6], [5.8, 4.6]], packs: [['daisy', 4, 6]], few: [['mushroom', 3]] },
  lawn: { name: 'The fountain', floors: [['stone', 0, -1.2, 9.5, 9.5, true]], big: [['fountain', 0, -1.2]], nooks: [[0, -4.1], [-5.7, -5.8], [5.7, -5.8]], packs: [['daisy', 2, 6], ['acorn', 1, 6]], few: [['flowerpot', 4]] },
  compost: { name: 'The compost corner', floors: [['soil', 0, -2, 11, 8, true]], big: [['leaves', -3.6, -3.4], ['leaves', 0.2, -4.6], ['leaves', 3.8, -3], ['barrow', -3.8, 2.4]], nooks: [[-5.6, -5.8], [5.6, -5.7], [0.4, -1.4], [3.4, 1.6]], packs: [['radish', 1, 5], ['acorn', 2, 5]], few: [['mushroom', 4]] },
  // ---- Lost property
  desk: { name: 'The front desk', floors: [['rug', 0, 1.6, 9, 5]], big: [['trunk', -3, -2.6], ['trunk', 0, -2.6], ['trunk', 3, -2.6], ['tallclock', 5.8, -5]], nooks: [[0, -4.2], [-5.5, -5.7], [-3, -4.2]], packs: [['key', 2, 5], ['button', 2, 6]], few: [['hat', 2]] },
  cases: { name: 'The luggage rack', big: [['bluecase', -4.4, -4.6], ['bluecase', -1.6, -4.6], ['bluecase', 1.6, -4.6], ['bluecase', 4.4, -4.6], ['bluecase', -4.4, -1.8], ['bluecase', 4.4, -1.8], ['trunk', -3.6, 3]], nooks: [[1.6, -1.8], [-1.6, -1.8], [4.6, 1.4]], packs: [['glove', 2, 4], ['button', 2, 6]], few: [['bluecase', 1], ['hat', 2]] },
  coats: { name: 'The cloakroom', floors: [['rug', 0, 1.4, 10, 4]], big: [['wardrobe', -3.7, -3.2], ['wardrobe', 3.7, -3.2]], nooks: [[-3.7, -5.1], [3.7, -5.1], [0, -5]], packs: [['glove', 3, 5], ['button', 2, 5]], few: [['hat', 5]] },
  music: { name: 'The music corner', floors: [['rug', 0, -1.4, 11, 8, true]], big: [['piano', 0, -3], ['gramophone', -4.7, -1], ['gramophone', 4.7, -1]], nooks: [[0, -5], [-4.7, -2.9], [4.7, -2.9]], packs: [['button', 3, 6], ['key', 1, 5]], few: [['hat', 3]] },
  lounge: { name: 'The waiting room', floors: [['rug', 0, -1, 7, 5]], big: [['armchair', -4.4, -3.6, 0.3], ['armchair', 4.4, -3.6, -0.3], ['armchair', 0, -4.4], ['globe', -5.2, 0.4]], nooks: [[-4.6, -5.9], [4.6, -5.9], [2.3, -5.8]], packs: [['glove', 2, 5], ['key', 2, 4]], few: [['hat', 2]] },
  parcels: { name: 'The parcel room', big: [['carton', -4.4, -4.6], ['carton', -1.4, -5], ['carton', 4.6, -4.6], ['carton', -4.6, -1], ['trunk', 3.6, 2.6]], nooks: [[1.8, -4.8], [4.4, -1.4], [0, -1.8], [-4.4, 2.6]], packs: [['button', 2, 6], ['glove', 1, 5]], few: [['hat', 2], ['carton', 1]] },
  clocks: { name: 'The clock hall', floors: [['stone', 0, 0, 5, 14]], big: [['tallclock', -4.8, -4], ['tallclock', 4.8, -4], ['tallclock', -4.8, 1.4], ['tallclock', 4.8, 1.4]], nooks: [[-4.8, -5.5], [4.8, -5.5], [4.8, -0.2]], packs: [['key', 3, 5], ['button', 1, 6]], few: [['hat', 3]] },
  brollies: { name: 'The umbrella stand', big: [['globe', -5, -4.8], ['umbrella', -1.6, -5.4, 0.2], ['umbrella', 2, -5, -0.2], ['umbrella', 1.4, -3.6, 0.1]], nooks: [[4.9, -5.6], [-5, 2.4], [-2.4, -3.4]], packs: [['umbrella', 1, 3], ['glove', 2, 5], ['key', 1, 4]] },
  // ---- Snow village
  rink: { name: 'The skating rink', ice: [[0, -1, 5]], big: [['snowlamp', -5.5, -5.6], ['snowlamp', 5.5, -5.6]], nooks: [[0, -2], [-1.8, 0.8], [2, -0.4], [0, -6.4]], packs: [['snowball', 2, 6]], few: [['skates', 3]] },
  square: { name: 'The bandstand', floors: [['stone', 0, -1.6, 10, 10, true]], big: [['bandstand', 0, -1.8], ['snowlamp', -5.4, 2.4], ['snowlamp', 5.4, 2.4]], nooks: [[0, -5], [-5.6, -5.6], [5.6, -5.6]], packs: [['bauble', 2, 6], ['gingerbread', 1, 6]], few: [['cocoa', 2]] },
  cabins: { name: 'The log cabins', big: [['cabin', -3.7, -2.6], ['cabin', 3.7, -2.6]], nooks: [[-3.7, -5.1], [3.7, -5.1], [0, -3]], packs: [['snowball', 2, 5], ['gingerbread', 2, 5]], few: [['cocoa', 3]] },
  wood: { name: 'The fir wood', big: [['fir', -4.6, -4], ['fir', 0, -2.8], ['fir', 4.6, -4], ['fir', -3, 2], ['fir', 3.2, 1.8]], nooks: [[0, -5.2], [-4.6, -6.3], [4.6, -6.3], [3.2, -0.4]], packs: [['snowball', 3, 5], ['bauble', 1, 6]] },
  hill: { name: 'The sledging hill', floors: [['snow', 0, -2, 12, 10, true]], big: [['sledge', -3.6, -3, 0.3], ['sledge', 3.4, -3.6, -0.2], ['sledge', 0, 0.6, 0.1], ['drift', 5, 2.4]], nooks: [[0, -5.6], [-5.4, -5.8], [5.6, -5.9]], packs: [['snowball', 3, 6]], few: [['skates', 2]] },
  cocoa: { name: 'The cocoa stall', floors: [['stone', 0, -2, 10, 7]], big: [['cart', -3, -3.6], ['sleigh', 3.4, -4], ['cocoa', -4.4, -1], ['cocoa', -3, -1], ['cocoa', -1.6, -1]], nooks: [[-3, -5.3], [3.4, -5.8], [5.4, 1.2]], packs: [['gingerbread', 3, 6]], few: [['cocoa', 2]] },
  snowmen: { name: 'The snowman garden', big: [['snowman', -4.4, -4.2], ['snowman', -1.4, -5], ['snowman', 4.6, -4.4], ['snowman', -4, 0.4], ['fir', 0.8, -1.4]], nooks: [[1.7, -5], [4.6, -1], [-1.4, 2]], packs: [['snowball', 2, 6], ['bauble', 1, 6]], few: [['snowman', 1]] },
  drifts: { name: 'The deep snow', floors: [['snow', 0, -1, 12, 11, true]], big: [['drift', -4.6, -4.8], ['drift', 0, -5.2], ['drift', 4.4, -1.4], ['drift', -4.4, 1.8]], nooks: [[4.6, -5], [-1, -2.2], [2, 1.6]], packs: [['snowball', 3, 6]], few: [['cocoa', 2]] },
  // ---- The old places, bigger
  kmix: { name: 'The mixing corner', big: [['mixer', -3.4, -3], ['mixer', 3.6, -3]], nooks: [[-3.4, -4.7], [3.6, -4.7], [0.1, -5.4]], packs: [['sugar', 2, 6], ['egg', 3, 5]], few: [['tomato', 3]] },
  kpots: { name: 'The stove', floors: [['stone', 0, -2.4, 10.5, 7]], big: [['pot', -3.2, -3.6], ['pot', 0.2, -4], ['pot', 3.6, -3.6]], nooks: [[-3.2, -5.6], [3.6, -5.6], [0.2, -5.9]], packs: [['tomato', 2, 4], ['egg', 2, 6]], few: [['bluemug', 1]] },
  kcups: { name: 'The mug shelf', big: [['toaster', -4.4, -4.6], ['bluemug', -1.6, -5], ['bluemug', 0.2, -5], ['bluemug', 3.8, -5], ['bluemug', -1.6, -3.2], ['bluemug', 2, -3.2], ['bluemug', 3.8, -3.2]], nooks: [[2, -5], [0.2, -3.2], [5.6, -3.2]], packs: [['sugar', 3, 6]], few: [['bluemug', 3]] },
  kjam: { name: 'The jam cupboard', big: [['jam', -4.4, -4.4], ['jam', -2.2, -4.8], ['jam', 0, -5], ['jam', 2.2, -4.8], ['jam', 4.4, -4.4]], nooks: [[-3.3, -6.2], [1.1, -6.4], [5.8, -6]], packs: [['muffin', 3, 6]], few: [['bluemug', 2]] },
  kplates: { name: 'The draining board', big: [['plate', -3.6, -4], ['plate', 0, -4.4], ['plate', 3.6, -4], ['toaster', 4, 1.6], ['spoon', -4, 2.4, 0.2]], nooks: [[-5.6, -6], [1.9, -5.8], [4, -0.2]], packs: [['muffin', 2, 5], ['sugar', 2, 6]], few: [['bluemug', 2]] },
  bears: { name: 'The teddy bears’ tea', floors: [['rug', 0, -1, 9, 8, true]], big: [['bear', -3.8, -3.4, 0.4], ['bear', 3.8, -3.4, -0.4]], nooks: [[-3.8, -5.6], [3.8, -5.6], [0, -5.4]], packs: [['marble', 3, 6], ['block', 1, 5]], few: [['duck', 2]] },
  dolls: { name: 'Doll house street', floors: [['stone', 0, 1.4, 13, 3]], big: [['dollhouse', -3.8, -3], ['dollhouse', 3.8, -3]], nooks: [[-3.8, -5.1], [3.8, -5.1], [0, -4]], packs: [['domino', 3, 4], ['marble', 1, 6]], few: [['duck', 2]] },
  robots: { name: 'The robot depot', big: [['bluerobot', -4.4, -4.6], ['bluerobot', -2, -4.6], ['bluerobot', 2.6, -4.6], ['bluerobot', 4.8, -4.6], ['drum', -4, 1.8], ['bluerobot', 4.4, 0.4]], nooks: [[0.3, -4.6], [2, -1.6], [-2.4, -2]], packs: [['block', 3, 5]], few: [['duck', 1], ['bluerobot', 1]] },
  blocks: { name: 'Block town', big: [['drum', 0, -3.4], ['beachball', -5, -5]], nooks: [[0, -5.4], [5.5, -5.6], [-5.2, 1.6]], packs: [['block', 4, 7], ['marble', 1, 7]], few: [['crayon', 3]] },
  light: { name: 'The lighthouse', floors: [['sand', 0, -1.6, 11, 9, true]], big: [['lighthouse', 0, -2]], nooks: [[0, -4.6], [-5.6, -5.7], [5.6, -5.7]], packs: [['shell', 4, 6]], few: [['rope', 2], ['crab', 2]] },
  cargo: { name: 'The container yard', big: [['container', -4, -3.8], ['container', 3.4, -4.4], ['container', 3.6, 1.2]], nooks: [[-4, -5.6], [3.4, -6.1], [3.6, -0.6]], packs: [['shell', 1, 5], ['fish', 3, 5]], few: [['barrel', 2]] },
  boats: { name: 'The boat shed', floors: [['water', 0, -2.4, 12, 7.5, true]], big: [['dinghy', -3.4, -4, 0.2], ['dinghy', 3.4, -4, -0.2], ['dinghy', 0, -1, 0.1]], nooks: [[-3.4, -5.8], [3.4, -5.8], [0, -2.9]], packs: [['shell', 2, 6]], few: [['rope', 3], ['crab', 1]] },
  catch: { name: 'The fish market', big: [['crate', -4.6, -4.8], ['crate', -2.6, -4.8], ['crate', 2.6, -4.8], ['crate', 4.6, -4.8], ['barrel', -4.6, 1.4]], nooks: [[0, -5], [-3.6, -6.4], [5, 1.4]], packs: [['fish', 4, 6]], few: [['crab', 3]] },
  stalls: { name: 'The stalls', floors: [['stone', 0, 1.2, 13, 3.4]], big: [['stall', -3.8, -3.2], ['stall', 3.8, -3.2]], nooks: [[-3.8, -5.1], [3.8, -5.1], [0, -4.6]], packs: [['dumpling', 3, 6]], few: [['stool', 4]] },
  cats: { name: 'The cat shelf', big: [['luckycat', -4.8, -4.8], ['luckycat', -2.6, -4.8], ['luckycat', 2, -4.8], ['luckycat', 4.4, -4.8], ['luckycat', -3.6, -2], ['luckycat', 3.2, -2]], nooks: [[-0.3, -4.8], [0, -2], [5.4, -1.9]], packs: [['teacup', 3, 6]], few: [['luckycat', 1], ['stool', 2]] },
  noodle: { name: 'Noodle corner', big: [['cart', -3.6, -4], ['cart', 3.4, -4.4], ['noodles', 0, -1.4], ['noodles', -3, 1]], nooks: [[-3.6, -5.7], [3.4, -6], [3.4, -1.4]], packs: [['dumpling', 2, 6], ['teacup', 1, 6]], few: [['stool', 3]] },
  gate: { name: 'The moon gate', floors: [['stone', 0, 0, 3.4, 14]], big: [['arch', 0, -3], ['lantern', -4.6, -5], ['lantern', 4.6, -5]], nooks: [[-5.6, -6.2], [5.6, -6.2], [0, -4.6]], packs: [['teacup', 2, 6], ['dumpling', 2, 5]], few: [['lantern', 3]] },
  steam: { name: 'The dumpling steamers', big: [['cart', 0, -4.6], ['luckycat', -4.8, -4.6]], nooks: [[0, -6.2], [5.4, -5.4], [-4.6, 1.6]], packs: [['dumpling', 5, 7]], few: [['luckycat', 1], ['stool', 2]] },
  cloth: { name: 'The picnic cloth', big: [['basket', -3.4, -3.8], ['cake', 3, -3.8], ['pie', 0, -0.6]], nooks: [[-3.4, -5.6], [3, -5.7], [5.6, 1]], packs: [['cookie', 2, 6], ['berry', 3, 6]], few: [['sandwich', 3]] },
};

const FLOATS = new Set(['duck', 'fish', 'dinghy', 'buoy']);
export type Search = { map: string; hide: string; bombs?: number; walls?: number };
/** Lays out a big map. `map` names the zones, row by row from the far end; `hide` says what is tucked away where, as "duck pond" or "leaves:duck shed". */
export function chart(s: Search): { w: number; d: number; zones: Zone[]; build: (l: Layout) => void } {
  const rows = s.map.split('|').map(r => r.trim().split(/\s+/)), cols = rows[0].length, w = cols * CELL_W, d = rows.length * CELL_D;
  const middle = (c: number, r: number): [number, number] => [(c + 0.5) * CELL_W - w / 2, (r + 0.5) * CELL_D - d / 2];
  const zones = rows.flatMap((r, j) => r.map((id, i) => { const [x, z] = middle(i, j); return { name: PARTS[id].name, x, z, w: CELL_W, d: CELL_D }; }));
  return { w, d, zones, build: l => {
    // Start in the bottom row, in a gap between two zones or in front of the middle one.
    const plots = rows.flatMap((r, j) => r.map((id, i) => { const [x, z] = middle(i, j); return { id, part: PARTS[id], x, z, f: l.rnd() < 0.5 ? -1 : 1, nooks: PARTS[id].nooks.map((_, n) => n) }; }));
    // Low walls between zones, always with a wide way through.
    const wall = s.walls ?? 0.6;
    for (let j = 0; j < rows.length; j++) for (let i = 0; i < cols; i++) {
      const [x, z] = middle(i, j), hw = CELL_W / 2, hd = CELL_D / 2;
      if (i < cols - 1 && l.rnd() < wall) l.wall(x + hw - 0.4, z - hd + (j ? 0.4 : 0), x + hw + 0.4, z - 2.4).wall(x + hw - 0.4, z + 2.4, x + hw + 0.4, z + hd - (j < rows.length - 1 ? 0.4 : 3.6));
      if (j < rows.length - 1 && l.rnd() < wall) l.wall(x - hw + (i ? 0.4 : 0), z + hd - 0.4, x - 2.4, z + hd + 0.4).wall(x + 2.4, z + hd - 0.4, x + hw - (i < cols - 1 ? 0.4 : 0), z + hd + 0.4);
    }
    for (const { part, x, z, f } of plots) {
      for (const [look, a, b, w, d, round] of part.floors ?? []) l.floor(look, x + a * f, z + b, w, d, round);
      for (const [a, b, r] of part.ice ?? []) l.slippery(x + a * f, z + b, r);
      for (const [id, a, b, yaw] of part.big ?? []) l.at(id, x + a * f, z + b, 0, (yaw ?? 0) * f);
    }
    for (const h of s.hide.split(',').map(t => t.trim())) {
      const [what, where] = h.split(' '), plot = plots.find(p => p.id === where && p.nooks.length); if (!plot) throw new Error(`no room for ${h}`);
      const [a, b] = plot.part.nooks[plot.nooks.splice(Math.floor(l.rnd() * plot.nooks.length), 1)[0]], [cover, holds] = what.split(':');
      if (holds) l.cover(cover, holds, plot.x + a * plot.f, plot.z + b); else l.at(what, plot.x + a * plot.f, plot.z + b);
    }
    const box = (p: { x: number; z: number }): [number, number, number, number] => [p.x - 6.3, p.z - 6.8, p.x + 6.3, p.z + 6.8];
    for (const p of plots) for (const [id, n] of p.part.few ?? []) l.strew(id, n, ...box(p));
    for (const p of plots) for (const [id, groups, each] of p.part.packs) l.patches(id, groups + 1, each, ...box(p));
    // Nothing grows on water, and only what floats may stand there.
    const wet = l.floors.filter(f => f.look === 'water'); l.puts = l.puts.filter(p => FLOATS.has(p.id) || p.holds || !wet.some(f => ((p.x - f.x) / (f.w / 2 + 0.3)) ** 2 + ((p.z - f.z) / (f.d / 2 + 0.3)) ** 2 < 1));
    if (s.bombs) l.strew('bomb', s.bombs);
  } };
}
export { COVERS };
