// Achievements. Plain data: the page at /games/achievements/ reads the raw save with this list, so nothing here may touch the page or the store.
import { ITEMS } from './data.ts';
import { ODDS } from './dreams.ts';
import { FOE_IDS, standing } from './foes.ts';
import type { FeatList } from '../../shared/feats.ts';
const past = (floor: number) => (s: any) => s.deep > floor;
const pals = (s: any, how = 2) => FOE_IDS.filter(id => standing(id, Number(s.slept?.[id]) || 0) >= how).length;
const things = (s: any) => ITEMS.filter(i => s.gear?.[i.id] > 0).length;
/** The ones without `when` or `count` are noticed in sim.ts (`deeds`) or main.ts. */
export const FEATS: FeatList = { game: 'catnaps-and-catacombs', title: 'Catnaps & Catacombs', key: 'catnaps-and-catacombs-1', list: [
  { id: 'cellar', name: 'Bedtime, Your Majesty', how: 'Put King Gristle to bed on floor 12.', points: 10, when: past(12) },
  { id: 'larder', name: 'Off Your Feet, Marge', how: 'Put Big Marge to bed on floor 24.', points: 15, when: past(24) },
  { id: 'caves', name: 'All Five Agree', how: 'Put the Five Sisters to bed on floor 48.', points: 25, when: past(48) },
  { id: 'tombs', name: 'The Answer Was a Sphinx', how: 'Put the Sphinx to bed on floor 72.', points: 35, when: past(72) },
  { id: 'lullaby', name: 'The Lullaby', how: 'Reach the end of the story on floor 96.', points: 60, when: past(96) },
  { id: 'depths', name: 'Behind the Pillow', how: 'Reach floor 121, in the Dreaming Depths.', points: 35, count: s => [s.deep, 121] },
  { id: 'nap', name: 'A Proper Nap', how: 'Send the party home for a proper nap.', points: 10, when: s => s.naps >= 1 },
  { id: 'naps', name: 'Professional', how: 'Take ten proper naps.', points: 20, count: s => [s.naps, 10] },
  { id: 'ten', name: 'Room by the Fire', how: 'Make friends with ten kinds of monster.', points: 15, count: s => [pals(s), 10] },
  { id: 'all', name: 'Everybody’s Friend', how: 'Make friends with everyone in the monster book.', points: 35, count: s => [pals(s), FOE_IDS.length] },
  { id: 'best', name: 'Best Friends', how: 'Have one best friend in the monster book.', points: 15, when: s => pals(s, 3) >= 1 },
  { id: 'dress', name: 'Nothing Left in the Box', how: 'Find every thing there is to wear.', points: 30, count: s => [things(s), ITEMS.length] },
  { id: 'mended', name: 'More Patch Than Lid', how: 'Bring one thing to wear up to level 20.', points: 20, count: s => [Math.max(0, ...ITEMS.map(i => Number(s.gear?.[i.id]) || 0)), 20] },
  { id: 'mouse', name: 'Mouser', how: 'Catch the toy mouse 25 times.', points: 10, count: s => [s.stats?.mice, 25] },
  { id: 'odd', name: 'What a Strange Dream', how: 'Reach the goal of an odd dream.', points: 15, special: true, when: s => s.done?.length >= 1 },
  { id: 'odds', name: 'Sleeps Like a Pretzel', how: 'Reach the goal of every odd dream.', points: 50, special: true, count: s => [s.done?.length, ODDS.length] },
  { id: 'solo', name: 'One-Cat Show', how: 'Put a big monster to bed with one cat, on floor 24 or deeper.', points: 25, special: true },
  { id: 'close', name: 'By a Whisker', how: 'Put a big monster to bed with a party of five and only one cat still on its feet.', points: 20, special: true },
  { id: 'kind', name: 'One-Sided Riddle', how: 'Put the Sphinx to bed with only claws, or with only magic. Three cats at least.', points: 25, special: true },
  { id: 'backs', name: 'After You. No, After You', how: 'Put a big monster to bed on floor 24 or deeper with nobody in the front row.', points: 20, special: true },
  { id: 'purr', name: 'Morale Officer', how: 'Stroke your own cats twenty times during one visit.', points: 10, secret: true },
] };
