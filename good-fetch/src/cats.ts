// Who bats, who fetches, and what each of them does. Plain data.
import type { CatId } from './sim.ts';
export type Cat = { id: CatId; name: string; from: number; trick: string; short: string; about: string; hero: string; fur: string; sock: string };
export const CATS: Cat[] = [
  { id: 'midna', name: 'Midna', from: 1, trick: 'Long look', short: 'See where the ball will go, five bounces ahead.', about: 'Midna studies a throw the way other cats study a fridge. Her tongue is part of the method.', hero: 'wizard', fur: '#ab8f6c', sock: '#ab8f6c' },
  { id: 'toby', name: 'Toby', from: 4, trick: 'Heavy yarn', short: 'A big ball that rolls straight through the first seven dark bulbs.', about: 'Toby wound this one himself. It has a potato in it.', hero: 'fighter', fur: '#cf7a35', sock: '#fdf8ef' },
  { id: 'lene', name: 'Lene', from: 8, trick: 'Two strands', short: 'Splits in two at the first bulb it hits.', about: 'Lene never does one thing at a time, except her naps.', hero: 'cleric', fur: '#fdf8ef', sock: '#fdf8ef' },
  { id: 'chego', name: 'Chego', from: 14, trick: 'Zoomies', short: 'Hardly bounces. It races along whatever it touches.', about: 'It is three in the morning somewhere. Chego threw it with that in mind, and then he ran after it.', hero: 'barbarian', fur: '#b8925f', sock: '#fdf8ef' },
  { id: 'cassian', name: 'Cassian', from: 22, trick: 'Second paw', short: 'Tap while it flies, and a paw out of the dark bats it once more.', about: 'Nobody saw Cassian move. Nobody ever does.', hero: 'rogue', fur: '#383034', sock: '#383034' },
  { id: 'triscuit', name: 'Triscuit', from: 32, trick: 'Static', short: 'Drifts towards the nearest bulb with a gold ring.', about: 'Four years at one bird feeder. She knows how to lean towards a thing.', hero: 'ranger', fur: '#8f8878', sock: '#fdf8ef' },
];
export const catOf = (id: CatId) => CATS.find(c => c.id === id)!;
export const DOG_WAYS = [
  { name: 'Winston', way: 'Slow and steady, and his is the widest basket on the street.', first: 1 },
  { name: 'Umbreon', way: 'A small basket, but she runs for every ball that falls.', first: 3 },
  { name: 'Buster', way: 'Once in each throw, a ball that lands on his nose goes back up.', first: 5 },
];
