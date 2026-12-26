// The achievements. Only plain data here: the page at /games/achievements/ reads this list and the raw save.
import type { FeatList } from '../../shared/feats.ts';
import { HOLES, deeds, earned } from './holes.ts';

const won = (n: number) => (s: any): [number, number] => [deeds(s).won, n];
export const FEATS: FeatList = { game: 'pocket-void', title: 'Pocket Void', key: 'pocket-void-1', list: [
  { id: 'won-5', name: 'First Helping', how: 'Win 5 stages', points: 10, count: won(5) },
  { id: 'won-12', name: 'Second Helping', how: 'Win 12 stages', points: 15, count: won(12) },
  { id: 'won-20', name: 'Midnight Snack', how: 'Win 20 stages', points: 25, count: won(20) },
  { id: 'won-32', name: 'Lost and Found', how: 'Win 32 stages', points: 35, count: won(32) },
  { id: 'won-44', name: 'The Whole World', how: 'Win all 44 stages', points: 60, count: won(44) },
  { id: 'stars-30', name: 'Starters', how: 'Collect 30 stars', points: 15, count: s => [deeds(s).stars, 30] },
  { id: 'stars-75', name: 'Main Course', how: 'Collect 75 stars', points: 30, count: s => [deeds(s).stars, 75] },
  { id: 'stars-all', name: 'Clean Plate', how: 'Earn three stars on all 44 stages', points: 75, count: s => [deeds(s).threes, 44] },
  { id: 'holes', name: 'Hole Collection', how: 'Earn every hole', points: 20, count: s => [HOLES.filter(h => earned(h, deeds(s))).length - 1, HOLES.length - 1] },
  { id: 'eaten', name: 'Bottomless', how: 'Swallow 5,000 things in all', points: 15, count: s => [deeds(s).eaten, 5000] },
  { id: 'clean', name: 'Steady Hand', how: 'Win 15 bomb stages without a single bomb', points: 20, count: s => [deeds(s).clean, 15] },
  { id: 'nose', name: 'A Nose for It', how: 'Win a big map, from stage 23 on, before the arrow ever helps', points: 25, special: true },
  { id: 'every-corner', name: 'Every Corner', how: 'Uncover the whole of a big map, then win it', points: 25, special: true },
  { id: 'big-pull', name: 'Fifteen Is the Charm', how: 'Swallow 12 things during one pull of the Lucky Horseshoe', points: 30, special: true },
  { id: 'plain', name: 'Nothing Fancy', how: 'Three stars on Midnight Feast (20) with the Plain Pocket', points: 30, special: true },
  { id: 'no-clocks', name: 'Who Needs Clocks?', how: 'Win Beat the Clock (12) without swallowing an alarm clock', points: 25, special: true },
  { id: 'avalanche', name: 'Avalanche', how: 'Swallow 15 things within one second', points: 20, special: true },
  { id: 'late', name: 'Fashionably Late', how: 'Win with less than one second left', points: 15, special: true },
  { id: 'diet', name: 'On a Diet', how: 'Let the clock run out without swallowing a thing', points: 10, special: true, secret: true },
] };
