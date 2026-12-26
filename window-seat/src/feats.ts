// Achievements. Read by the page at /games/achievements/ too, so nothing here may touch the page or the store.
import type { FeatList } from '../../shared/feats.ts';
const size = (v: any) => Object.values(v).filter((x: any) => x > 0).length, sum = (v: any) => Object.values(v).reduce((a: number, b: any) => a + b, 0);
const far = (id: string, name: string, how: string, n: number, points: number) => ({ id, name, how, points, count: (s: any): [number, number] => [size(s.stars), n] });
const hour = (id: string, name: string, n: number, points: number) => ({ id, name, how: `Reach hour ${n} of the long day.`, points, count: (s: any): [number, number] => [s.best, n] });
export const FEATS: FeatList = {
  game: 'window-seat', title: 'Window Seat', key: 'window-seat-1', list: [
    far('first', 'A seat in the sun', 'Finish your first window.', 1, 5), far('ten', 'Regular visitor', 'Finish 10 windows.', 10, 10), far('twenty', 'Feels at home', 'Finish 20 windows.', 20, 20), far('thirty', 'Knows every sill', 'Finish 30 windows.', 30, 30), far('forty', 'Half the house', 'Finish 40 windows.', 40, 30), far('eighty', 'The best seat', 'Finish all 80 windows.', 80, 45),
    { id: 'stars-60', name: 'Sixty stars', how: 'Earn 60 stars.', points: 15, count: s => [sum(s.stars), 60] }, { id: 'stars-120', name: 'Not a cat too many', how: 'Earn 120 stars.', points: 20, count: s => [sum(s.stars), 120] }, { id: 'stars-200', name: 'A sky full of them', how: 'Earn 200 stars.', points: 30, count: s => [sum(s.stars), 200] },
    hour('hour-4', 'Elevenses', 4, 10), hour('hour-7', 'Afternoon person', 7, 25), hour('hour-10', 'Is it still today?', 10, 45),
    { id: 'cats-250', name: 'Up you get', how: 'Have 250 cats get up.', points: 10, count: s => [s.left, 250] }, { id: 'cats-1500', name: 'Head of seating', how: 'Have 1,500 cats get up.', points: 25, count: s => [s.left, 1500] },
    { id: 'days-5', name: 'Same time, same sill', how: 'Finish 5 daily windows, on any days you like.', points: 15, count: s => [size(s.days), 5] },
    { id: 'cross', name: 'Cross draught', how: 'Fill a row and a column with one cat.', points: 10, special: true },
    { id: 'three', name: 'Three at once', how: 'Fill three lines with one cat.', points: 25, special: true },
    { id: 'crowd', name: 'Somebody opened a tin', how: 'Have 9 cats get up at once.', points: 20, special: true },
    { id: 'empty', name: 'Where did everybody go?', how: 'Leave the window completely empty, after at least 8 cats.', points: 25, special: true },
    { id: 'warm-three', name: 'Good light today', how: 'Warm three patches with one cat.', points: 20, special: true },
    { id: 'reader', name: 'Speed reader', how: 'Clear a whole pile of books with one cat.', points: 20, special: true },
    { id: 'just-there', name: 'Just there, thank you', how: 'Put Triscuit, full of static, in the only place left that suits her.', points: 15, special: true },
    { id: 'early', name: 'Early bird', how: 'Reach hour 5 of the long day with at most 60 cats.', points: 20, special: true },
    { id: 'purr', name: 'Do not disturb', how: 'Pet a sleeping cat in the window five times.', points: 10, special: true, secret: true },
  ],
};
