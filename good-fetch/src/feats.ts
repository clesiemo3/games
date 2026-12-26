// Achievements. Read by the page at /games/achievements/ too, so nothing here may touch the page or the store.
import type { FeatList } from '../../shared/feats.ts';
const beaten = (s: any) => Object.values(s.stars).filter((v: any) => v > 0).length, stars = (s: any) => Object.values(s.stars).reduce((a: number, b: any) => a + b, 0);
const far = (id: string, name: string, how: string, n: number, points: number) => ({ id, name, how, points, count: (s: any): [number, number] => [beaten(s), n] });
const shiny = (id: string, name: string, n: number, points: number) => ({ id, name, how: `Earn ${n} stars.`, points, count: (s: any): [number, number] => [stars(s), n] });
export const FEATS: FeatList = {
  game: 'good-fetch', title: 'Good Fetch', key: 'good-fetch-1', list: [
    far('truce', 'The truce', 'Light your first picture.', 1, 5), far('tree', 'Who pulled the plug?', 'Light 10 pictures.', 10, 15), far('sill', 'Seen from the street', 'Light 20 pictures.', 20, 20),
    far('porch', 'Porch light', 'Light 30 pictures.', 30, 25), far('garden', 'Prints in the snow', 'Light 40 pictures.', 40, 30), far('roofs', 'Good reception', 'Light 50 pictures.', 50, 35), far('sky', 'Peace, mostly', 'Light all 60 pictures.', 60, 60),
    shiny('stars-60', 'Sixty stars', 60, 15), shiny('stars-120', 'Hundred and twenty stars', 120, 30), shiny('stars-180', 'Every star there is', 180, 45),
    { id: 'fetch-25', name: 'Good fetch', how: 'Have 25 balls fetched.', points: 10, count: s => [s.fetched, 25] },
    { id: 'company', name: 'All six of them', how: 'Light a picture with each cat.', points: 15, count: s => [Object.values(s.cats).filter((v: any) => v > 0).length, 6] },
    { id: 'string-5', name: 'A string of five', how: 'Light 5 pictures in one endless string.', points: 15, count: s => [s.best, 5] },
    { id: 'string-12', name: 'Once round the house', how: 'Light 12 pictures in one endless string.', points: 35, special: true, count: s => [s.best, 12] },
    { id: 'every-bulb', name: 'Not one left dark', how: 'Light every single bulb yourself, on 5 different levels.', points: 25, special: true, count: s => [s.full.length, 5] },
    { id: 'garland', name: 'The whole garland', how: 'Light 22 bulbs with one throw.', points: 25, special: true },
    { id: 'three-in-row', name: 'Again! Again! Again!', how: 'Three throws in a row end in the basket.', points: 25, special: true },
    { id: 'double', name: 'Two at once', how: 'Get two balls into the basket with one throw.', points: 15, special: true },
    { id: 'nose', name: 'By a nose', how: 'Finish a picture after Buster’s nose sent the ball back up.', points: 20, special: true },
    { id: 'plain', name: 'No tricks', how: 'From level 20 on, earn three stars without a trick throw.', points: 20, special: true },
    { id: 'last-ball', name: 'Down to the last ball', how: 'Finish a picture with the very last ball.', points: 10, special: true },
    { id: 'purr', name: 'More important things', how: 'Stop throwing, and pet the cat until it purrs.', points: 5, special: true, secret: true },
  ],
};
