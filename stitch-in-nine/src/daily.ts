// The daily square: a quilt pattern made from its date, the same for everybody. Never change how it is made: people finish old days too.
import { hardness, reason, shape } from './logic.ts';
import type { Puzzle } from './book.ts';
const NAMES = ['Made from old shirts', 'Four corners, no arguments', 'Nobody sit on it yet', 'Measured twice', 'Grandmother would unpick it', 'Mostly straight', 'For the good chair', 'A square deal', 'Somebody’s favourite pillow', 'Not for the dog', 'Already slept on', 'It looked bigger in the shop', 'The leftover threads', 'Turned the right way up', 'Goes with nothing', 'Tea stain not included', 'Third try', 'A pattern, on purpose', 'Pinned, then sat upon', 'Very nearly symmetrical', 'To be framed one day', 'The blue one was taken', 'Warm in theory', 'Folded in a drawer'];
const LOOKS = [['#cb3e46', '#33437c', '#f3bf3e', '#fffdf6'], ['#2f8f8b', '#dd8036', '#fffdf6', '#2d6a48'], ['#8661b9', '#ee9bb0', '#33437c', '#f3dfb4'], ['#2d6a48', '#cb3e46', '#f3dfb4', '#a9cb4c'], ['#33437c', '#9fcfe4', '#fffdf6', '#d65f80'], ['#8e2f3f', '#dd8036', '#f3bf3e', '#f3dfb4'], ['#4b86cc', '#f3bf3e', '#fffdf6', '#33437c'], ['#d65f80', '#2f8f8b', '#f3dfb4', '#8e2f3f']];
const GROUND = ['#ecdfc3', '#b7d5e2', '#b8c9a2', '#ecc5c0', '#f0d28c', '#bfe0d2'], SIDES = [15, 10, 11, 12, 13, 13, 14]; // Sunday is the big one
export const isDay = (s: string) => /^20\d\d-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s + 'T12:00:00Z'));
function dice(text: string) { let a = 2166136261; for (const c of text) a = Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return (t ^ (t >>> 14)) >>> 0; }; }
export function daily(day: string): Puzzle {
  const roll = dice('stitch ' + day), n = SIDES[new Date(day + 'T12:00:00Z').getUTCDay()], some = (k: number) => Array.from({ length: k }, () => roll() % 2);
  for (let tries = 0; ; tries++) {
    // Squares and diamonds round the middle, laid over each other, with a few loose patches. Everything is counted in half squares.
    const ring = some(16), diamond = some(32), loose = new Set(Array.from({ length: 3 }, () => `${roll() % n} ${roll() % n}`)), lay = roll() % 3, on: number[] = [], far: number[] = [];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const a = Math.abs(2 * x - n + 1) >> 1, b = Math.abs(2 * y - n + 1) >> 1, r = Math.max(a, b), d = a + b, both = `${r} ${d - r}`;
      const v = lay === 0 ? ring[r] ^ diamond[d] : lay === 1 ? diamond[d] ^ diamond[16 + r - (d - r)] : ring[r] & diamond[d] | diamond[16 + r - (d - r)] & ring[8 + (d - r)];
      on.push(v ^ (loose.has(both) ? 1 : 0)); far.push(lay === 0 ? r : d);
    }
    const full = on.reduce((s, v) => s + v, 0) / on.length, s = shape(n, n, on), most = Math.max(...s.rows.map(r => r.length)), empty = s.rows.some(r => !r.length);
    if (tries < 3000 && (full < 0.42 || full > 0.72 || most > 5 || empty)) continue;
    const r = reason(s, on.map(() => -1)); if (!r.done || (tries < 3000 && (r.rounds < 3 || r.rounds > 14))) continue;
    const look = LOOKS[roll() % LOOKS.length], step = 1 + roll() % 2, cloth = GROUND[roll() % GROUND.length];
    return { ...s, id: 'day-' + day, name: NAMES[roll() % NAMES.length], on, paint: on.map((v, i) => (v ? look[(far[i] >> (step - 1)) % 2] : look[2 + ((far[i] >> 1) % 2)])), cloth, hard: hardness(s, r.rounds) };
  }
}
