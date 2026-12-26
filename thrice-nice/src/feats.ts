// Achievements. Plain data only: the page at /games/achievements/ reads this and the raw save.
import type { FeatList } from '../../shared/feats.ts';

const stars = (s: any): number[] => Array.isArray(s?.stars) ? s.stars.map((n: unknown) => typeof n === 'number' && n > 0 ? Math.min(3, n) : 0) : [];
const beaten = (n: number) => (s: any): [number, number] => [stars(s).filter(Boolean).length, n];
const best = (s: any) => Math.max(0, ...Object.values(s?.days ?? {}).filter((n): n is number => typeof n === 'number'));

export const FEATS: FeatList = {
  game: 'thrice-nice', title: 'Thrice Nice', key: 'thrice-nice-1',
  list: [
    { id: 'first', name: 'First Order', points: 5, how: 'Beat a level.', count: beaten(1) },
    { id: 'ten', name: 'Regular Customer', points: 10, how: 'Beat 10 levels.', count: beaten(10) },
    { id: 'thirty', name: 'Full Display', points: 20, how: 'Beat 30 levels.', count: beaten(30) },
    { id: 'sixty', name: 'Shop Favourite', points: 30, how: 'Beat 60 levels.', count: beaten(60) },
    { id: 'hundred', name: 'Thrice and Thrice Again', points: 70, how: 'Beat all 100 levels.', count: beaten(100) },
    { id: 'stars-150', name: 'Star Collector', points: 25, how: 'Collect 150 stars.', count: s => [stars(s).reduce((a, b) => a + b, 0), 150] },
    { id: 'stars-300', name: 'Not One Missing', points: 75, how: 'Get three stars on all 100 levels.', count: s => [stars(s).reduce((a, b) => a + b, 0), 300] },
    { id: 'open-late', name: 'Open Late', points: 10, how: 'Score 10,000 on an Endless board.', count: s => [s?.endless ?? 0, 10000] },
    { id: 'night-shift', name: 'Night Shift', points: 30, how: 'Score 100,000 on one Endless board.', count: s => [s?.endless ?? 0, 100000] },
    { id: 'daily', name: 'Daily Special', points: 25, special: true, how: 'Score 15,000 on a Daily board. Try it as often as you like.', count: s => [best(s), 15000] },
    { id: 'cascade', name: 'And It Kept Going', points: 20, special: true, how: 'Have one swap set off 7 rounds of matches.' },
    { id: 'two-big', name: 'The Big Two', points: 40, special: true, how: 'Swap two five-in-a-line pieces with each other.' },
    { id: 'clean-sweep', name: 'Clean Sweep', points: 30, special: true, how: 'Clear 50 pieces with one swap.' },
    { id: 'two-specials', name: 'Two for One', points: 10, special: true, how: 'Make two special pieces with one swap.' },
    { id: 'crumb', name: 'By a Crumb', points: 15, special: true, secret: true, how: 'Win a level on your very last move.' },
    { id: 'first-go', name: 'No Practice Needed', points: 25, special: true, how: 'Get three stars on your first try at a level past 10.' },
    { id: 'both-guests', name: 'Come Along, Both of You', points: 15, special: true, how: 'Catch two visitors with one swap (from level 60).' },
    { id: 'two-bells', name: 'Peal of Bells', points: 25, special: true, how: 'Ring two bells with one swap (from level 75).' },
    { id: 'last-plate', name: 'Table for Three', points: 20, special: true, how: 'Fill three place settings with one swap (from level 90).' },
  ],
};
