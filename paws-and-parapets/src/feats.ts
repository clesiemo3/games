// Achievements. The page at /games/achievements/ reads this too, from the raw save, so only plain data may be imported here.
import type { FeatList } from '../../shared/feats.ts';
type Raw = { stars: Record<string, number>; endless: Record<string, number> };
const KEYS = ['k', '', 'a', 't'], MAPS = 27;
const at = (s: Raw, id: number, key: string) => Number(s.stars[id + key]) || 0;
/** Maps won on any level, out of a run of them. */
const won = (from: number, to: number) => (s: Raw): [number, number] => [Array.from({ length: to - from + 1 }, (_, i) => from + i).filter(id => KEYS.some(k => at(s, id, k) > 0)).length, to - from + 1];
/** The same total as in the game: a House Cat win counts as Kitten too. */
const total = (s: Raw) => { let n = 0; for (let id = 1; id <= MAPS; id++) n += Math.max(at(s, id, 'k'), at(s, id, '')) + at(s, id, '') + at(s, id, 'a') + at(s, id, 't'); return n; };
const count = (s: Raw, key: string, least: number) => { let n = 0; for (let id = 1; id <= MAPS; id++) if (at(s, id, key) >= least) n++; return n; };
const endless = (n: number) => (s: Raw): [number, number] => [Math.max(0, ...Object.values(s.endless).map(Number)), n];
/** What the special ones ask for. `main.ts` checks them, and a test shows that each can be done. */
export const TRIO = 3, STRIKE = 8, EAGER = 6;
export const FEATS: FeatList = {
  game: 'paws-and-parapets', title: 'Paws & Parapets', key: 'nine-lives-keep-1',
  list: [
    { id: 'first', name: 'First Watch', how: 'Win on The Long Rug.', points: 5, count: won(1, 1) },
    { id: 'house', name: 'House Trained', how: 'Win every map in The Sunny House.', points: 10, count: won(1, 4) },
    { id: 'yard', name: 'Outdoor Cat', how: 'Win every map in The Wild Backyard.', points: 15, count: won(5, 8) },
    { id: 'roofs', name: 'Three Good Dogs', how: 'Win every map on The Midnight Rooftops.', points: 20, count: won(9, 12) },
    { id: 'snow', name: 'Cold Paws, Warm Treats', how: 'Win every map in The Snowy Village.', points: 25, count: won(13, 17) },
    { id: 'sea', name: 'Sand in the Fur', how: 'Win every map at The Windy Seaside.', points: 30, count: won(18, 22) },
    { id: 'nod', name: 'Squeaky Clean', how: 'Win every map in The Land of Nod.', points: 40, count: won(23, 27) },
    { id: 'sixty', name: 'Bright-Eyed', how: 'Collect 60 stars.', points: 15, count: s => [total(s), 60] },
    { id: 'heap', name: 'A Sky of Your Own', how: 'Collect 160 stars.', points: 25, count: s => [total(s), 160] },
    { id: 'purrfect', name: 'Purrfect', how: 'Win three stars on every map as House Cat.', points: 45, count: s => [count(s, '', 3), MAPS] },
    { id: 'stripes', name: 'Earning Your Stripes', how: 'Win five maps as Tiny Tiger.', points: 20, count: s => [count(s, 't', 1), 5] },
    { id: 'tiger', name: 'Not So Tiny', how: 'Win every map as Tiny Tiger.', points: 60, count: s => [count(s, 't', 1), MAPS] },
    { id: 'late', name: 'Night Shift', how: 'Clear 20 waves in endless mode.', points: 15, count: endless(20) },
    { id: 'later', name: 'Forty Winks', how: 'Clear 40 waves in endless mode.', points: 30, special: true, count: endless(40) },
    { id: 'trio', name: 'Three Is a Party', how: 'Win map 5 or later without ever having more than three cats.', points: 25, special: true },
    { id: 'claws', name: 'No Magic Before Breakfast', how: 'Win map 8 or later with claw heroes only, as House Cat or harder.', points: 25, special: true },
    { id: 'hands', name: 'Paws Off the Buttons', how: 'Win map 9 or later without Yarn Drop or Big Yawn, as House Cat or harder.', points: 20, special: true },
    { id: 'walkies', name: 'Short Walkies', how: 'Send a boss home before it gets halfway.', points: 20, special: true },
    { id: 'eager', name: 'Cannot Wait', how: 'Start six waves early in one battle, and win it.', points: 20, special: true },
    { id: 'strike', name: 'Strike!', how: 'Catch eight enemies with one Yarn Drop.', points: 15, special: true },
    { id: 'door', name: 'I Am the Door', how: 'Let one Fighter hold six enemies at the same time.', points: 10, special: true },
    { id: 'crumb', name: 'One Crumb Left', how: 'Win with a single life left.', points: 10, special: true, secret: true },
  ],
};
