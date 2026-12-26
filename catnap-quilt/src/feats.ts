// Achievements. Plain data only: the page at /games/achievements/ reads this list and the raw save.
import type { FeatList } from '../../shared/feats.ts';
import { TIERS } from './puzzle.ts';
import { TRAIL, finishedTrail } from './trail.ts';

const list = (v: unknown): string[] => (Array.isArray(v) ? v : []);
const trail = (need: number) => (s: any): [number, number] => [finishedTrail(s).length, need];
const solved = (need: number) => (s: any): [number, number] => [Object.values(s.solved ?? {}).reduce<number>((a, b) => a + (Number(b) || 0), 0), need];

export const FEATS: FeatList = { game: 'catnap-quilt', title: 'Catnap Quilt', key: 'catnap-quilt-1', list: [
  { id: 'trail-1', name: 'Off the doorstep', how: 'Finish a quilt on the Quilt Trail.', points: 5, count: trail(1) },
  { id: 'trail-10', name: 'First patch', how: 'Finish 10 trail quilts.', points: 15, count: trail(10) },
  { id: 'trail-30', name: 'Well travelled', how: 'Finish 30 trail quilts.', points: 25, count: trail(30) },
  { id: 'trail-50', name: 'Past the garden gate', how: 'Finish 50 trail quilts.', points: 30, count: trail(50) },
  { id: 'trail-all', name: 'Everybody in', how: `Finish all ${TRAIL.length} trail quilts.`, points: 75, count: trail(TRAIL.length) },
  { id: 'quilts-25', name: 'Regular napper', how: 'Finish 25 quilts, of any kind.', points: 15, count: solved(25) },
  { id: 'quilts-100', name: 'Professional sleeper', how: 'Finish 100 quilts, of any kind.', points: 40, count: solved(100) },
  { id: 'every-size', name: 'Every bed in the house', how: 'Finish every size of quilt, with and without dogs.', points: 25, count: s => [TIERS.filter(t => s.solved?.[t.id] > 0).length, TIERS.length] },
  { id: 'daily-20', name: 'Calendar cat', how: 'Finish 20 daily quilts, on any days. Past ones count.', points: 20, count: s => [new Set([...list(s.days), ...list(s.pastDays)]).size, 20] },
  { id: 'last-treat', name: 'Licked the bowl', how: 'Finish a quilt with only one fish treat left.', points: 15, special: true },
  { id: 'quick-doze', name: 'Power nap', how: 'Finish a 6 by 6 quilt in 30 seconds, without hints or a replay.', points: 30, special: true },
  { id: 'no-crosses', name: 'No notes needed', how: 'Finish an 8 by 8 or bigger without one cross. No hints, replay or auto crosses.', points: 40, special: true },
  { id: 'spotless', name: 'Let sleeping dogs lie', how: 'Finish a 10 by 10 with dogs with all three treats, without hints or a replay.', points: 60, special: true },
  { id: 'midna-last', name: 'Saved the best for last', how: 'On an 8 by 8 or bigger, find Midna last. No hints or replay.', points: 25, special: true },
  { id: 'top-down', name: 'Lights out, row by row', how: 'On a 7 by 7 or bigger, find the cats from the top row down. No hints or replay.', points: 35, special: true },
  { id: 'under-blanket', name: 'Something is purring', how: 'Find a cat under a blanket before it slides off. No hints or replay.', points: 40, special: true },
  { id: 'winston', name: 'Winston objects', how: 'Try to seat a cat right beside Winston.', points: 5, special: true, secret: true },
] };
