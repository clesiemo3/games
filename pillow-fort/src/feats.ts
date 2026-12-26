// Achievements. Read by the page at /games/achievements/ too, so nothing here may touch the page or the store.
import type { FeatList } from '../../shared/feats.ts';
import { LEVELS, starsIn } from './levels.ts';
import type { Room } from './levels.ts';
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0), inRoom = (r: Room) => LEVELS.filter(l => l.room === r), ROOM_IDS: Room[] = ['living', 'kitchen', 'bedroom', 'attic', 'hall'];
const won = (s: any, list = LEVELS) => list.filter(l => s.done.includes(l.id)).length, stars = (s: any, list = LEVELS) => sum(list.map(l => starsIn(s, l)));
const room = (r: Room, name: string, where: string, points: number) => ({ id: `room-${r}`, name, how: `Take all ten forts ${where}.`, points, count: (s: any): [number, number] => [won(s, inRoom(r)), inRoom(r).length] });
const starry = (n: number, name: string, points: number) => ({ id: `stars-${n}`, name, how: `Earn ${n} stars.`, points, count: (s: any): [number, number] => [stars(s), n] });
const best = (n: number, name: string, points: number) => ({ id: `points-${n}k`, name, how: `Reach ${n},000 points, adding up your best at every fort.`, points, count: (s: any): [number, number] => [sum(LEVELS.map(l => s.done.includes(l.id) ? s.best[l.id] ?? 0 : 0)), n * 1000] });
export const FEATS: FeatList = {
  game: 'pillow-fort', title: 'Pillow Fort', key: 'pillow-fort', list: [
    { id: 'first', name: 'Special delivery: cat', how: 'Take your first fort.', points: 5, count: s => [won(s), 1] },
    room('living', 'The living room is a mess', 'in the living room', 15), room('kitchen', 'Who took the saucepan?', 'in the kitchen', 20), room('bedroom', 'Nobody slept here', 'in the bedroom', 20), room('attic', 'Dust on every whisker', 'in the attic', 25), room('hall', 'Mind the vacuum', 'in the hallway', 30),
    { id: 'everyone', name: 'Room for everyone', how: 'Take all 50 forts.', points: 30, count: s => [won(s), LEVELS.length] },
    starry(60, 'Glow stars on the ceiling', 15), starry(100, 'Bright enough to read by', 25), starry(130, 'The dogs are impressed', 35),
    { id: 'whole-room', name: 'Not a cushion out of place', how: 'Earn all 30 stars in any one room.', points: 30, count: s => [Math.max(...ROOM_IDS.map(r => stars(s, inRoom(r)))), 30] },
    { id: 'tricks', name: 'Everyone has a talent', how: 'Use the trick of each of the four cats.', points: 10, count: s => [['toby', 'chego', 'midna', 'cassian'].filter(c => s.seen[c] === true).length, 4] },
    best(60, 'Biscuits by the box', 20), best(120, 'Biscuits by the pallet', 25),
    { id: 'one-cat', name: 'One cat is plenty', how: 'Take a fort with a single cat, from the kitchen on.', points: 25, special: true },
    { id: 'four-home', name: 'The rest of us are asleep', how: 'Take a fort while four cats stay at home.', points: 30, special: true },
    { id: 'sweep', name: 'Spring cleaning', how: 'Break seven things with one cat.', points: 20, special: true },
    { id: 'two', name: 'Two biscuits, please', how: 'Win over two dogs with one cat.', points: 20, special: true },
    { id: 'undressed', name: 'Hat off, biscuit in', how: 'Knock the armour off a dog and win that dog over with the same cat.', points: 15, special: true },
    { id: 'bounce', name: 'No jumping on the bed', how: 'Bounce off a bed, and land on a dog with the same cat.', points: 20, special: true },
    { id: 'wind', name: 'The wind did it', how: 'Land on a dog in the moving air of the attic without using a trick.', points: 15, special: true },
    { id: 'vacuum', name: 'Next stop: lap', how: 'Land on a dog who is riding the vacuum.', points: 20, special: true },
    { id: 'tidy', name: 'As if nobody had been here', how: 'Take a fort without breaking a single thing.', points: 20, special: true },
    { id: 'one-more', name: 'Word gets round', how: 'Call one more cat.', points: 10, special: true, secret: true },
  ],
};
