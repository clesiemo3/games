// The nine samplers as puzzles, in order of difficulty. Built one by one when asked for.
import { shape, type Shape } from './logic.ts';
import { CLOTH, SAMPLERS, THREAD } from './pictures.ts';
import { FLIP, ORDER } from './tuned.ts';
/** `on`: what the player stitches. `paint`: the colour of every square when finished, '' for cloth. */
export type Puzzle = Shape & { id: string; name: string; on: number[]; paint: string[]; cloth: string; hard: number };
export type Sheet = { id: string; name: string; line: string; ids: string[] };
export const BOOK: Sheet[] = SAMPLERS.map(s => ({ id: s.id, name: s.name, line: s.line, ids: ORDER[s.id].map(o => o[0]) }));
export const IDS = BOOK.flatMap(s => s.ids), COUNT = IDS.length;
export const sheetOf = (id: string) => BOOK.find(s => s.ids.includes(id));
export const numberOf = (id: string) => IDS.indexOf(id) + 1;
export const HARD: Record<string, number> = Object.fromEntries(Object.values(ORDER).flat().map(o => [o[0], o[2]]));
/** One to five, for the small needles on a button. */
export const level = (id: string) => [30, 65, 120, 240, 1e9].findIndex(n => (HARD[id] ?? 0) <= n) + 1;
/** The few that take a real evening. */
export const tough = (id: string) => (HARD[id] ?? 0) >= 480;
const made = new Map<string, Puzzle>();
export function get(id: string): Puzzle | null {
  const old = made.get(id); if (old) return old;
  const a = SAMPLERS.flatMap(s => s.pictures).find(p => p.id === id); if (!a) return null;
  const text = a.art.join(''), on = [...text].map((c, i) => (c >= 'A' && c <= 'Z' ? 1 : 0) ^ (FLIP[id]?.includes(i) ? 1 : 0));
  const p: Puzzle = { ...shape(a.art[0].length, a.art.length, on), id, name: a.name, on, paint: [...text].map(c => (c === '.' ? '' : THREAD[c.toUpperCase()])), cloth: CLOTH[a.cloth], hard: HARD[id] };
  made.set(id, p); return p;
}
