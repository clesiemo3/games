// The achievements of As Advertised. Plain data: the page at /games/achievements/ reads this list too.
import type { FeatList } from '../../shared/feats.ts';
const beaten = (n: number) => (s: any): [number, number] => [s.won?.length ?? 0, n], sum = (o: any) => Object.values(o ?? {}).reduce((a: number, b) => a + Number(b), 0) as number;
export const FEATS: FeatList = {
  game: 'as-advertised', title: 'As Advertised', key: 'gate-squad', list: [
    { id: 'first-road', name: 'It Is Real', how: 'Beat the first stage', points: 5, count: beaten(1) },
    { id: 'rug', name: 'Unwound', how: 'Beat Colonel Crank on stage 4', points: 10, count: beaten(4) },
    { id: 'kitchen', name: 'Just Desserts', how: 'Beat The Great Wobble on stage 8', points: 15, count: beaten(8) },
    { id: 'attic', name: 'Past Bedtime', how: 'Beat Grandfather Tock on stage 16', points: 25, count: beaten(16) },
    { id: 'shed', name: 'Watertight', how: 'Beat The Watering Can\'t on stage 26', points: 25, count: beaten(26) },
    { id: 'bath', name: 'Pulled the Plug', how: 'Beat Admiral Quack on stage 32', points: 30, count: beaten(32) },
    { id: 'the-end', name: 'Ad Skipped', how: 'Beat all 40 stages', points: 75, count: beaten(40) },
    { id: 'homecoming', name: 'Room for One More', how: 'Bring 100 soldiers home on 15 different stages', points: 30, count: s => [(s.won ?? []).filter((n: number) => n >= 100).length, 15] },
    { id: 'workshop', name: 'Fully Equipped', how: 'Fill every upgrade in the workshop', points: 15, count: s => [sum(s.up), 20] },
    { id: 'first-perk', name: 'Terms Apply', how: 'Buy a perk for the endless road', points: 5, count: s => [Math.min(1, sum(s.perks)), 1] },
    { id: 'all-perks', name: 'Premium Edition', how: 'Own every perk at its highest level', points: 40, count: s => [sum(s.perks), 26] },
    { id: 'far-1', name: 'Round the Bend', how: 'Reach 1000 m on the endless road', points: 10, count: s => [s.best ?? 0, 1000] },
    { id: 'far-2', name: 'No End in Sight', how: 'Reach 2500 m on the endless road', points: 35, count: s => [s.best ?? 0, 2500] },
    { id: 'three-bosses', name: 'Third Time Lucky', how: 'Beat three bosses in one run on the endless road', points: 25, special: true },
    { id: 'nobody-lost', name: 'Not a Scratch', how: 'Win stage 21 or later without losing a single soldier to a toy, a crate or a pin', points: 30, special: true },
    { id: 'no-gates', name: 'I Read the Small Print', how: 'Beat Colonel Crank on stage 4 without walking through a single gate', points: 40, special: true },
    { id: 'peas-only', name: 'Peas, Please', how: 'Win a boss stage with only the Pea Popper: no other popper picked up', points: 30, special: true },
    { id: 'wrong-gates', name: 'Playing Like the Ad', how: 'Walk through two red gates on one stage and win anyway', points: 20, special: true },
    { id: 'big-bang', name: 'Domino Effect', how: 'Pop 20 toys with a single bang', points: 15, special: true },
    { id: 'full-house', name: 'Standing Room Only', how: 'Have 400 soldiers at once', points: 10, special: true },
    { id: 'one-left', name: 'Somebody Had to Do It', how: 'Win a stage with three soldiers or fewer left of a squad that once had 20', points: 10, special: true, secret: true },
  ],
};
