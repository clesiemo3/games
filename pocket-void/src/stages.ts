// The first twenty stages, one new idea at a time, and the daily one made from the date. Stages 21 to 44 are in more.ts.
import { Layout, type Stage, type ThemeId } from './layout.ts';
import { KINDS } from './kinds.ts';
import { hash, random } from './random.ts';
import { more } from './more.ts';

export type Plan = { theme: ThemeId; name: string; tip: string; w: number; d: number; time: number; need: Record<string, number>; build: (l: Layout) => void; fill?: [id: string, groups: number, each: number][] } & Pick<Stage, 'search' | 'most' | 'dim' | 'zones'>;
const PI = Math.PI;

const first: Plan[] = [
  // ---- Picnic
  { theme: 'picnic', name: 'First Crumbs', tip: 'Swallow what the cards show.', w: 14, d: 19, time: 60, need: { berry: 22, cookie: 14 }, fill: [['berry', 3, 5], ['cookie', 2, 5]], build: l => {
    l.row('berry', 0, 4.4, 0, -1.5, 6).ring('cookie', 0, -5, 2.2, 8).ring('berry', 0, -5, 0.9, 4);
    l.row('berry', -4.5, 3, -4.5, -3, 5).row('berry', 4.5, 3, 4.5, -3, 5).row('cookie', -3.4, 6, -5.6, 5, 3).row('cookie', 3.4, 6, 5.6, 5, 3);
    l.at('sandwich', -4.8, -6.6, 0, 0.4).at('sandwich', 4.8, -6.6, 0, -0.4).at('apple', -2.4, 0.6).at('apple', 2.4, 0.6);
  } },
  { theme: 'picnic', name: 'Room for More', tip: 'Every bite fills the ring. A full ring means a bigger hole, and bigger bites.', w: 16, d: 22, time: 75, need: { apple: 12, pie: 3 }, fill: [['apple', 2, 5], ['cupcake', 3, 5], ['berry', 3, 6], ['sandwich', 3, 3], ['pie', 1, 1]], build: l => {
    l.block('berry', 0, 4, 4, 3, 0.95).ring('cupcake', -5, 2, 1.2, 6).ring('cupcake', 5, 2, 1.2, 6);
    l.ring('apple', 0, -2.4, 2.2, 6).at('juice', 0, -2.4).row('apple', -6.4, -3, -6.4, -6, 3).row('sandwich', 6.2, -2, 6.2, -6.4, 4, 0.3);
    l.at('pie', -3.4, -8).at('pie', 3.4, -8).at('pie', 0, -7).strew('cookie', 14).strew('berry', 10);
  } },
  { theme: 'picnic', name: 'Sandwich Towers', tip: 'Take away the bottom and the whole tower comes down.', w: 17, d: 23, time: 85, need: { sandwich: 24, teapot: 4 }, fill: [['teapot', 2, 1], ['sandwich', 4, 3], ['cookie', 3, 7], ['berry', 3, 6], ['apple', 2, 4], ['juice', 2, 3]], build: l => {
    for (const [x, z] of [[-3, 5.5], [3, 5.5]]) l.stack(['cookie', 'cookie', 'cookie', 'cookie', 'cookie', 'cookie'], x, z);
    for (const [x, z] of [[-5.4, 1.5], [0, 2], [5.4, 1.5], [-3, -3], [3, -3]]) l.stack(['sandwich', 'sandwich', 'sandwich', 'sandwich', 'berry'], x, z);
    l.at('teapot', -5.5, -8).at('teapot', 5.5, -8).at('teapot', 0, -8.5).ring('cupcake', 0, -8.5, 2.1, 8).strew('berry', 18).strew('cookie', 8);
  } },
  { theme: 'picnic', name: 'Something Ticking', tip: 'Striped bombs cost 10 seconds each. Steer round them.', w: 18, d: 24, time: 95, need: { cupcake: 30, cake: 1 }, fill: [['cupcake', 4, 5], ['cookie', 4, 7], ['apple', 3, 4], ['sandwich', 2, 3], ['pie', 3, 1], ['berry', 2, 7]], build: l => {
    l.block('cupcake', -5, 5, 3, 3, 1.05).block('cupcake', 5, 5, 3, 3, 1.05).at('bomb', 0, 4.4).at('bomb', -5, 2.2).at('bomb', 5, 2.2);
    l.ring('apple', 0, -0.4, 1.9, 6).at('juice', 0, -0.4);
    l.at('cake', 0, -7.6).ring('bomb', 0, -7.6, 3.9, 5, PI * 0.88, PI * 2.12).ring('pie', 0, -7.6, 2.55, 2, 0.1, PI - 0.1);
    l.row('sandwich', -7.4, -1.5, -7.4, -8, 5, 0.2).row('sandwich', 7.4, -1.5, 7.4, -8, 5, -0.2).at('teapot', -4.4, -3).at('teapot', 4.4, -3).strew('berry', 26);
  } },
  // ---- Toy room
  { theme: 'toys', name: 'The Long Way In', tip: 'A crayon is too long to drop in flat. Tip it in from one end.', w: 17, d: 23, time: 90, need: { crayon: 16, duck: 14, racer: 2 }, fill: [['racer', 2, 1], ['crayon', 4, 3], ['duck', 4, 3], ['block', 4, 6], ['marble', 3, 7], ['domino', 3, 4]], build: l => {
    l.block('block', 0, 4.6, 5, 3, 1.1);
    for (let i = 0; i < 5; i++) l.at('crayon', -5.8, 4.5 - i * 1.5, 0, 0.15 * (i % 2 ? 1 : -1)).at('crayon', 5.8, 4.5 - i * 1.5, 0, 0.15 * (i % 2 ? -1 : 1));
    l.ring('duck', 0, -2.4, 2.6, 7).ring('marble', 0, -2.4, 1.2, 7).at('racer', 0, -8, 0, PI / 2);
    for (let i = 0; i < 9; i++) { const t = PI + PI * i / 8; l.at('domino', Math.cos(t) * 5.4, -4.4 + Math.sin(t) * 4.8, 0, -t); }
    l.strew('marble', 12).at('bomb', -3.2, -6.4).at('bomb', 3.2, -6.4);
  } },
  { theme: 'toys', name: 'Roll Call', tip: 'Round things roll. A nudge can send them into your hole, or away from it.', w: 18, d: 24, time: 80, need: { marble: 62, beachball: 6 }, fill: [['beachball', 4, 1], ['marble', 6, 7], ['duck', 4, 3], ['block', 3, 5], ['crayon', 3, 2]], build: l => {
    l.heap('marble', -4.6, 4.6).heap('marble', 4.6, 4.6).block('marble', 0, 0.6, 4, 3, 0.8);
    l.row('beachball', -6, -8, 6, -8, 4).at('beachball', 0, -4.4).at('duck', -3, -3).at('duck', 3, -3).at('duck', -6.6, -1).at('duck', 6.6, -1).at('duck', 0, -10);
    l.row('crayon', -5.6, -4.8, 5.6, -4.8, 2, PI / 2).at('bomb', -2.2, -6.2).at('bomb', 2.2, -6.2).at('bomb', -7.8, 1.6).at('bomb', 7.8, 1.6).strew('block', 14);
  } },
  { theme: 'toys', name: 'Trouble on Top', tip: 'Some towers wear a bomb. Topple those from the side, or leave them be.', w: 19, d: 25, time: 105, need: { block: 70, drum: 3 }, fill: [['racer', 4, 1], ['block', 4, 6], ['duck', 3, 4], ['marble', 3, 7], ['crayon', 3, 2]], build: l => {
    const four = ['block', 'block', 'block', 'block'];
    for (const x of [-6, -2, 2, 6]) l.stack(Math.abs(x) === 2 ? four : [...four, 'bomb'], x, 5);
    for (const x of [-7.5, -3.8, 0, 3.8, 7.5]) l.stack(x === 0 || Math.abs(x) > 7 ? [...four, 'block'] : [...four, 'bomb'], x, 0.8);
    l.heap('block', -5.6, -4).heap('block', 5.6, -4).at('drum', -4, -9.4).at('drum', 4, -9.4).at('drum', 0, -5);
    l.row('duck', -1.6, -9.6, 1.6, -9.6, 3).row('racer', -8, -8, 8, -8, 2).row('duck', -8.4, 3.4, 8.4, 3.4, 2).strew('duck', 5).strew('marble', 14);
  } },
  { theme: 'toys', name: 'Wind-Up Parade', tip: 'The robots march round and round. Wait on their path, and mind the bomb in line.', w: 22, d: 28, time: 115, need: { robot: 6, bear: 1 }, fill: [['racer', 6, 1], ['drum', 2, 1], ['beachball', 6, 1], ['duck', 5, 4], ['block', 4, 7], ['domino', 4, 4], ['crayon', 4, 3]], build: l => {
    const loop: [number, number][] = [[-7.6, 5], [7.6, 5], [7.6, -5.4], [-7.6, -5.4]];
    l.walk('robot', loop, 1.7, 7);
    const spare = l.puts[3]; spare.id = 'bomb';
    l.at('bear', 0, -9.6).at('drum', -6, -9.8).at('drum', 6, -9.8).heap('block', 0, 0.4).ring('duck', 0, 0.4, 3.2, 8).at('bomb', -3.4, -8).at('bomb', 3.4, -8);
    l.row('beachball', -4.6, -3, 4.6, -3, 2).row('racer', -4.8, 2.6, 4.8, 2.6, 2).strew('marble', 18, -5.8, -3.8, 5.8, 3.6).strew('block', 14).strew('duck', 5);
  } },
  // ---- Kitchen
  { theme: 'kitchen', name: 'Sticky Business', tip: 'Syrup slows the hole to a crawl. Skirt round it, or cross it once and make it count.', w: 19, d: 25, time: 110, need: { egg: 38, mug: 18, jam: 5 }, fill: [['jam', 4, 1], ['egg', 5, 5], ['mug', 4, 4], ['sugar', 3, 7], ['muffin', 3, 6], ['spoon', 3, 2]], build: l => {
    l.puddle(-4.6, 2, 3).puddle(4.8, -1.4, 3.2).puddle(-1, -7.6, 2.6);
    l.block('egg', -4.6, 2, 3, 3, 0.95).block('egg', 4.8, -1.4, 3, 3, 0.95).row('egg', -1.5, 5.5, 1.5, 5.5, 4);
    l.ring('mug', 0, -2.6, 1.9, 5).row('mug', -8, -4, -8, 4, 4).at('jam', -1, -7.6).at('jam', 7, -9.6).at('jam', -7.4, -9.6).at('spoon', 5, 5, 0, 0.3).at('spoon', 5.4, 7, 0, -0.2);
    l.at('bomb', 1.4, 1.6).at('bomb', -4.6, -4.6).at('bomb', 3.8, -7.4).strew('sugar', 26).strew('tomato', 5);
  } },
  { theme: 'kitchen', name: 'Rolling Boil', tip: 'These bombs are on the move. Watch the loop, then dart through.', w: 20, d: 26, time: 115, need: { muffin: 34, pot: 3 }, fill: [['muffin', 3, 6], ['jam', 6, 1], ['plate', 4, 1], ['tomato', 4, 4], ['egg', 4, 7], ['mug', 3, 4]], build: l => {
    l.block('muffin', 0, 1, 4, 4, 1.05).walk('bomb', l.circle(0, 1, 4.6), 2, 3).row('muffin', -8, 7, -8, 1, 6).row('muffin', 8, 7, 8, 1, 6);
    l.at('pot', -5, -9.6).at('pot', 5, -9.6).at('pot', 0, -9.8).walk('bomb', [[-8.4, -6.8], [8.4, -6.8]], 2.4, 2);
    l.row('tomato', -4, -5, 4, -5, 5).row('mug', -6, 9, -3.4, 9, 2).row('mug', 3.4, 9, 6, 9, 2).at('jam', -8.4, -3.6).at('jam', 8.4, -3.6).at('plate', -8, -10.4).at('plate', 8, -10.4).strew('sugar', 26).strew('mug', 4);
  } },
  { theme: 'kitchen', name: 'Between the Boards', tip: 'The hole cannot pass under a chopping board. Find the way round.', w: 22, d: 28, time: 125, need: { plate: 14, spoon: 12, toaster: 2 }, fill: [['spoon', 6, 3], ['plate', 4, 1], ['jam', 5, 1], ['muffin', 4, 6], ['sugar', 3, 7], ['tomato', 4, 4]], build: l => {
    l.wall(-11, 3.6, 2.6, 4.8).wall(-2.6, -3.6, 11, -2.4);
    l.block('sugar', -5, 8, 4, 3, 0.9).block('sugar', 5.5, 7, 3, 3, 0.9).row('mug', -8.6, 10.4, -8.6, 7, 3).at('tomato', 8.8, 10).at('tomato', 8.8, 7);
    for (const x of [-7.6, -3.8, 0]) l.stack(['plate', 'plate', 'plate', 'plate'], x, 0.6);
    l.row('spoon', 4.6, 1.2, 8, 1.2, 1, 0.2).at('spoon', 8, -0.6, 0, -0.2).at('spoon', 4.4, -0.8, 0, 0.1).at('bomb', 7.6, 3).at('bomb', -5.7, 2.4).at('bomb', -5.6, -1.6);
    l.at('toaster', 6.4, -9).at('toaster', -6.6, -10).row('spoon', -8, -6, 0, -6, 3, 0.4).at('jam', 0, -10.6).at('jam', 3, -6).at('jam', 9, -5.6).row('mug', 1.6, -8.4, -3.4, -8.4, 3).at('bomb', 3.6, -10.6).strew('egg', 22).strew('mug', 4);
  } },
  { theme: 'kitchen', name: 'Beat the Clock', tip: 'Not much time here, but every alarm clock you swallow gives 8 seconds back.', w: 21, d: 27, time: 60, need: { tomato: 24, mixer: 2 }, fill: [['pot', 3, 1], ['tomato', 4, 4], ['jam', 7, 1], ['plate', 6, 1], ['mug', 4, 4], ['muffin', 4, 7]], build: l => {
    l.at('clock', -6.6, 5.6).at('clock', 6.6, 5.6).at('clock', 0, 0.9).at('clock', -8.6, -5).at('clock', 8.6, -5).at('clock', 0, -11.6);
    l.block('tomato', 0, 5, 3, 2, 1.25).ring('tomato', 0, 0.9, 2, 7).block('muffin', -6.6, 2, 3, 3, 0.95).block('muffin', 6.6, 2, 3, 3, 0.95);
    l.at('mixer', -4.6, -10).at('mixer', 4.6, -10).row('pot', -5, -5.6, 5, -5.6, 2).at('toaster', 0, -7.4).row('jam', -9, -8, 9, -8, 2).row('jam', -4.8, -0.9, 4.8, -0.9, 2);
    l.at('bomb', -8.6, 7.4).at('bomb', 8.6, 7.4).at('bomb', -2.2, -10.8).at('bomb', 2.2, -10.8).walk('bomb', [[-8.6, -2.8], [8.6, -2.8]], 2.2, 2).strew('egg', 20).strew('plate', 4);
  } },
  // ---- Harbour
  { theme: 'harbour', name: 'Down the Drift', tip: 'The arrows push you along. Ride them one way, and walk back beside them.', w: 21, d: 28, time: 100, need: { crab: 11, buoy: 12, barrel: 5 }, fill: [['barrel', 4, 1], ['crab', 3, 3], ['buoy', 2, 3], ['crate', 4, 1], ['shell', 3, 7], ['rope', 3, 3]], build: l => {
    l.current(-9.5, -9, -6, 9, 0, -2.4).current(6, -9, 9.5, 9, 0, 2.4).current(-6, -12.4, 6, -9, 2.4, 0);
    l.row('buoy', -7.8, 6, -7.8, -6, 5).row('buoy', 7.8, -6, 7.8, 6, 5).walk('crab', [[-4.4, 4.6], [4.4, 4.6], [4.4, 1.6], [-4.4, 1.6]], 1.3, 5).ring('crab', 0, -3.4, 2.4, 5);
    l.at('barrel', -3, -10.6).at('barrel', 0, -10.6).at('barrel', 3, -10.6).at('barrel', 0, -3.4).block('shell', 0, 7.6, 6, 2, 0.95).at('bomb', -7.8, -8).at('bomb', 7.8, -8).at('bomb', -4.6, -6.4).at('bomb', 4.6, -6.4);
    l.strew('shell', 14, -5.4, -7.5, 5.4, 9).strew('fish', 14, -5.4, -7.5, 5.4, 9).strew('rope', 4, -5.4, -7.5, 5.4, 9);
  } },
  { theme: 'harbour', name: 'Lock Gates', tip: 'A gate opens once your hole reaches the size painted on it.', w: 21, d: 29, time: 115, need: { fish: 44, dinghy: 4 }, fill: [['dinghy', 2, 1], ['crate', 6, 1], ['barrel', 5, 1], ['fish', 5, 5], ['shell', 3, 7], ['rope', 4, 3]], build: l => {
    l.wall(-10.5, 3.4, -2.4, 4.6).wall(2.4, 3.4, 10.5, 4.6).gate(2, -2.4, 3.6, 2.4, 4.4);
    l.wall(-10.5, -5.6, 3.6, -4.4).wall(8.4, -5.6, 10.5, -4.4).gate(4, 3.6, -5.4, 8.4, -4.6);
    l.block('shell', -6, 9.4, 4, 4, 0.95).block('fish', 6, 9.4, 3, 4, 1.15);
    l.row('crate', -8, 1, -4, 1, 2).row('barrel', 4, 1, 8, 1, 2).row('rope', -7.4, -2, 0, -2, 4).row('buoy', 3, -2.4, 9, -2.4, 3).at('crate', 0, 1).at('bomb', -5.8, 2.4).at('bomb', 1.8, -1).at('bomb', -9.4, -3).strew('fish', 14, -10.5, -4, 10.5, 3).strew('crab', 5, -10.5, -4, 10.5, 3);
    l.at('dinghy', -6.6, -8, 0, 0.3).at('dinghy', -1.6, -11, 0, -0.2).at('dinghy', 5, -11.4, 0, 0.1).at('dinghy', -7.4, -12, 0, 0).at('bomb', 1.8, -8.4).at('bomb', -3.8, -9).strew('fish', 8, -10, -14, 10, -6.4);
  } },
  { theme: 'harbour', name: 'Magnet Crane', tip: 'Swallow a magnet and, for five seconds, everything that fits comes to you. Except bombs.', w: 22, d: 29, time: 90, need: { shell: 100, crate: 12 }, fill: [['shell', 9, 7], ['crate', 5, 1], ['fish', 4, 6], ['barrel', 4, 1], ['buoy', 4, 3]], build: l => {
    l.at('magnet', 0, 7.4).at('magnet', -7.6, -1).at('magnet', 7.6, -1).at('magnet', 0, -8);
    for (const [x, z] of [[-3, 4.6], [3, 4.6], [-8, 1.8], [8, 1.8]]) l.ring('shell', x, z, 1.5, 8).ring('shell', x, z, 0.6, 3);
    l.block('shell', 0, 0, 5, 3, 0.95).heap('crate', -6.4, -8, 2).heap('crate', 6.4, -8, 2).row('rope', -4, -3.6, 4, -3.6, 4).row('buoy', -9.6, -4.4, 9.6, -4.4, 2).ring('barrel', 0, -11.4, 1.8, 3, PI, PI * 2);
    l.at('bomb', 0, 3).at('bomb', -5.2, 0).at('bomb', 5.2, 0).at('bomb', -2.6, -7).at('bomb', 2.6, -7).strew('fish', 16).strew('rope', 5);
  } },
  { theme: 'harbour', name: 'Rush at the Docks', tip: 'Crates, currents, gates and rolling bombs. The lighthouse is the prize.', w: 26, d: 34, time: 150, need: { container: 4, lighthouse: 1 }, fill: [['container', 4, 1], ['dinghy', 9, 1], ['shell', 5, 7], ['fish', 5, 6], ['crate', 9, 1], ['barrel', 9, 1], ['crab', 5, 3], ['rope', 3, 3]], build: l => {
    l.wall(-13, 4, -6, 5).wall(6, 4, 13, 5).wall(-13, -6.6, -3.8, -5.6).wall(3.8, -6.6, 13, -5.6).gate(4, -3.8, -6.5, 3.8, -5.7);
    l.current(-11, -4.8, 11, -2, 2.4, 0).at('lighthouse', 0, -12.4);
    l.at('container', -7, -9.6, 0, 0.1).at('container', 7, -9.6, 0, -0.1).at('container', -7.6, -13, 0, 0).heap('crate', -7.6, 1.2, 2).heap('crate', 7.6, 1.2, 2).ring('barrel', 0, 1, 2.4, 6);
    l.walk('bomb', l.circle(0, 1, 4.4), 2.2, 2).at('bomb', -4, -8.2).at('bomb', 4, -8.2).block('shell', -6, 9, 4, 4, 0.95).block('fish', 6, 9, 4, 4, 1.15).row('rope', -9.6, -4.1, 9.6, -4.1, 6).at('dinghy', 7.6, -13.4).at('dinghy', -9.4, 7, 0, PI / 2);
    l.at('bomb', 0, 6.4);
  } },
  // ---- Night market
  { theme: 'market', name: 'Lantern Walk', tip: 'Two parades, going opposite ways. The gaps between the bombs are your doors.', w: 21, d: 28, time: 100, need: { lantern: 18, noodles: 8 }, fill: [['noodles', 6, 1], ['lantern', 3, 3], ['dumpling', 5, 7], ['luckycat', 4, 1], ['teacup', 3, 7], ['stool', 3, 4], ['skewer', 3, 2]], build: l => {
    l.walk('lantern', l.circle(0, 0, 7.6), 1.6, 12).walk('lantern', l.circle(0, 0, 4.6, -1), 1.4, 7);
    for (const i of [3, 9]) l.puts[i].id = 'bomb'; l.puts[14].id = 'bomb'; l.puts[17].id = 'bomb';
    l.ring('noodles', 0, 0, 1.9, 4).at('stool', 0, 0).block('dumpling', -6.4, 10.4, 4, 3, 0.95).block('teacup', 6.4, 10.4, 4, 3, 0.95).row('noodles', -7, -11.6, 7, -11.6, 3).row('skewer', -3.4, -10.4, 3.4, -10.4, 2, 0.3);
    l.strew('dumpling', 22).strew('teacup', 14).strew('stool', 6).strew('bomb', 3, -10, -13, 10, -8.6);
  } },
  { theme: 'market', name: 'The Tea House', tip: 'Tall stacks, tight doors. Clear a way in before you go for the big things.', w: 22, d: 29, time: 110, need: { teacup: 50, luckycat: 7, cart: 2 }, fill: [['luckycat', 4, 1], ['noodles', 5, 1], ['teacup', 7, 7], ['stool', 3, 3], ['skewer', 4, 2]], build: l => {
    l.wall(-7.4, 2.6, -2.2, 3.4).wall(2.2, 2.6, 7.4, 3.4).wall(-7.4, -6, -6.6, 2.6).wall(6.6, -6, 7.4, 2.6).wall(-7.4, -6.8, -2.2, -6).wall(2.2, -6.8, 7.4, -6);
    const cups = ['teacup', 'teacup', 'teacup', 'teacup', 'teacup'];
    for (const x of [-1.1, 0, 1.1]) l.stack(cups, x, 3);
    for (const [x, z] of [[-4.6, 0.6], [4.6, 0.6], [-4.6, -3.8], [4.6, -3.8]]) l.stack(['stool', 'teacup', 'teacup', 'teacup'], x, z);
    l.at('luckycat', 0, -1.6).at('luckycat', -2.6, -3.9).at('luckycat', 2.6, -3.9).at('luckycat', -9.4, -10).at('luckycat', 9.4, -10).at('cart', -4.4, -11).at('cart', 4.4, -11).at('noodles', 0, -9).row('noodles', -9.4, 0, 9.4, 0, 2);
    l.at('bomb', -2.7, 0.4).at('bomb', 2.7, 0.4).at('bomb', 0, -12.6).walk('bomb', [[-9.3, 5.4], [9.3, 5.4]], 2.2, 2).row('lantern', -9.6, -6, -9.6, -3, 2).row('lantern', 9.6, -6, 9.6, -3, 2).strew('dumpling', 12);
  } },
  { theme: 'market', name: 'Bomb Carousel', tip: 'The rings turn at different speeds. Slip in when the gaps line up.', w: 24, d: 31, time: 125, need: { skewer: 14, luckycat: 6, stall: 1 }, fill: [['cart', 5, 1], ['skewer', 7, 3], ['noodles', 7, 1], ['luckycat', 4, 1], ['dumpling', 4, 7], ['lantern', 4, 3], ['stool', 3, 3]], build: l => {
    l.at('stall', 0, -4).walk('bomb', l.circle(0, -4, 3.4), 1.5, 2).walk('bomb', l.circle(0, -4, 7.3, -1), 2.2, 4);
    l.ring('luckycat', 0, -4, 5.3, 5, 0.5, PI * 2 + 0.5 - 1.26).ring('dumpling', 0, -4, 5.4, 10, 0.75, PI * 2 + 0.2);
    l.puts = l.puts.filter((p, i) => p.id !== 'dumpling' || l.puts.slice(0, i).every(q => q.path || Math.hypot(p.x - q.x, p.z - q.z) > 1.5));
    for (let i = 0; i < 4; i++) l.at('skewer', -8.6, 9.6 - i * 1.6, 0, 0.1).at('skewer', 8.6, 9.6 - i * 1.6, 0, -0.1);
    l.heap('dumpling', -4, 7).heap('dumpling', 4, 7).at('cart', -8.8, -12).at('cart', 8.8, -12).row('noodles', -3, -13, 3, -13, 3).at('clock', 9.6, 2.6).at('clock', -9.6, 2.6).strew('lantern', 9).strew('stool', 5).strew('teacup', 14);
  } },
  { theme: 'market', name: 'Midnight Feast', tip: 'Everything you have learned, and a moon gate for dessert.', w: 26, d: 35, time: 190, need: { dumpling: 60, cart: 5, arch: 1 }, fill: [['stall', 4, 1], ['cart', 9, 1], ['noodles', 9, 1], ['luckycat', 5, 1], ['dumpling', 8, 7], ['lantern', 3, 3], ['teacup', 4, 7]], build: l => {
    l.wall(-13, 2.4, -3, 3.4).wall(3, 2.4, 13, 3.4).gate(3, -3, 2.5, 3, 3.3).wall(-4, -7.4, 4, -6.6);
    l.heap('dumpling', -6.6, 8).heap('dumpling', 6.6, 8).walk('bomb', [[-9.6, 5], [9.6, 5]], 2.2, 2).at('magnet', 0, 6.8).at('clock', 0, -5).puddle(0, -3.6, 2.6);
    l.block('dumpling', 0, 0, 4, 3, 0.95).walk('lantern', [[-9, 0.6], [-5, 0.6], [-5, -5], [-9, -5]], 1.4, 5).walk('lantern', [[9, 0.6], [9, -5], [5, -5], [5, 0.6]], 1.4, 5);
    l.puts.filter(p => p.id === 'lantern').forEach((p, i) => { if (i === 2 || i === 7) p.id = 'bomb'; });
    l.at('luckycat', -7, -2.2).at('luckycat', 7, -2.2).at('arch', 0, -13.4).at('cart', -8, -8.6).at('cart', 8, -8.6).at('cart', -8, -13.6).at('stall', 8, -13.4).walk('bomb', [[-5, -10.6], [5, -10.6]], 1.8, 2).row('noodles', -2.4, -8.5, 2.4, -8.5, 2);
    l.stack(['stool', 'stool', 'teacup', 'teacup'], -9.8, 12.6).stack(['stool', 'stool', 'teacup', 'teacup'], 9.8, 12.6).row('stool', -4, 13.6, 4, 13.6, 2).row('skewer', -5, 11.4, 5, 11.4, 2, 0.2);
  } },
];

const plans = [...first, ...more];

function make(id: string, p: Plan, seed: number): Stage {
  const l = new Layout(p.w, p.d, seed);
  p.build(l);
  for (const [id, groups, each] of p.fill ?? []) l.patches(id, groups, each);
  const { puts, walls, gates, puddles, currents, ice, floors, startX, startZ } = l;
  return { id, theme: p.theme, name: p.name, tip: p.tip, w: p.w, d: p.d, time: p.time, need: p.need, puts, walls, gates, puddles, currents, startX, startZ, search: p.search, most: p.most, dim: p.dim, zones: p.zones, ice: ice.length ? ice : undefined, floors };
}
export const COUNT = plans.length;
/** Names and themes, without building anything. */
export const LIST = plans.map((p, i) => ({ n: i + 1, theme: p.theme, name: p.name, tip: p.tip, search: !!p.search }));
/** How the list of stages is divided. The last chapter goes back to old places, so it goes by number, not by place. */
export const CHAPTERS: { from: number; to: number; theme: ThemeId; name?: string; line?: string }[] = [
  { from: 1, to: 4, theme: 'picnic' }, { from: 5, to: 8, theme: 'toys' }, { from: 9, to: 12, theme: 'kitchen' }, { from: 13, to: 16, theme: 'harbour' }, { from: 17, to: 20, theme: 'market' },
  { from: 21, to: 26, theme: 'garden' }, { from: 27, to: 32, theme: 'lost' }, { from: 33, to: 38, theme: 'snow' }, { from: 39, to: 44, theme: 'picnic', name: 'The Long Way Round', line: 'Old places, much bigger than you remember' },
];
export const stage = (n: number) => make(String(n), plans[n - 1], 700 + n);
export const hasBombs = (s: Stage) => s.puts.some(p => p.id === 'bomb');

// Only the first five places: anything added here would change the stage of dates gone by.
const PANTRY: Partial<Record<ThemeId, string[][]>> = {
  picnic: [['berry', 'cookie', 'cupcake'], ['apple', 'sandwich', 'juice'], ['pie', 'teapot'], ['cake', 'melon']],
  toys: [['marble', 'block', 'domino'], ['crayon', 'duck'], ['racer', 'beachball', 'robot'], ['drum']],
  kitchen: [['sugar', 'egg', 'muffin'], ['mug', 'tomato', 'spoon'], ['plate', 'jam'], ['toaster', 'pot']],
  harbour: [['shell', 'fish'], ['buoy', 'rope', 'crab'], ['crate', 'barrel'], ['dinghy']],
  market: [['dumpling', 'teacup'], ['skewer', 'lantern', 'stool'], ['noodles', 'luckycat'], ['cart']],
};
/** The stage for a date such as "2026-12-24". The same date always gives the same stage. */
export function daily(day: string): Stage {
  const seed = hash('pocket-void ' + day), rnd = random(seed), pick = <T>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const theme = pick(Object.keys(PANTRY) as ThemeId[]), [ones, twos, threes, fours] = PANTRY[theme]!;
  const a = pick(ones), a2 = pick(ones), b = pick(twos), c = pick(threes), big = pick(fours), last = rnd() < 0.5;
  const need: Record<string, number> = { [a]: 34 + Math.floor(rnd() * 12), [b]: 12 + Math.floor(rnd() * 5), [last ? big : c]: last ? 1 : 5 };
  const twist = Math.floor(rnd() * 4);
  const s = make('daily', { theme, name: 'Stage of the Day', tip: 'One fresh stage for everyone, made from today’s date.', w: 21, d: 28, time: 110, need, build: l => {
    if (twist === 0) l.puddle(-5, 1, 2.6).puddle(5, -4, 2.6);
    if (twist === 1) l.current(-9.6, -9, -6.6, 9, 0, -3).current(6.6, -9, 9.6, 9, 0, 3);
    if (twist === 2) { const s = rnd() < 0.5 ? 1 : -1; l.wall(s > 0 ? -10 : -3, 0.4, s > 0 ? 3 : 10, 1.4); }
    if (twist === 3) l.at('magnet', 0, 2);
    const spots: [number, number][] = [[-5.6, 6.4], [5.6, 6.4], [0, 4.6], [-5.6, -2], [5.6, -2]];
    for (const [x, z] of spots) {
      const id = rnd() < 0.5 ? a : a2, how = Math.floor(rnd() * 3);
      if (how === 0 && KINDS[id].shape !== 'ball') l.heap(id, x, z); else if (how === 1) l.block(id, x, z, 3, 3, 1.05); else l.ring(id, x, z, 1.5, 7);
    }
    if (rnd() < 0.7) l.walk('bomb', l.circle(0, -8.2, 4.2), 1.7, 2); else l.walk('bomb', [[-8.6, -5.4], [8.6, -5.4]], 2, 2);
    l.at(big, 0, -8.2).strew(big, 1).strew(c, 7).patches(b, 5, 4).patches(pick(twos), 3, 3).strew('bomb', 4).patches(a, 4, 6).patches(a2, 4, 6).strew('clock', 1);
  } }, seed);
  // Ask for most of what is there, never all of it.
  for (const id of Object.keys(s.need)) s.need[id] = Math.max(1, Math.min(s.need[id], Math.floor(s.puts.filter(p => p.id === id).length * 0.8)));
  return s;
}
export { type Stage };
