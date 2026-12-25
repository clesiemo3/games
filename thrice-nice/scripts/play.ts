// How many moves a player needs to finish a board, for many different starts.
import { newGame, swap, won, type Spec } from '../src/rules.ts';
import { careful, careless } from '../src/players.ts';
export function needed(spec: Spec, seed: number, who: 'careful' | 'careless', limit: number) {
  const s = newGame({ ...spec, moves: limit }, seed);
  let r = (seed >>> 0) % 2147483646 + 1; const random = () => (r = r * 48271 % 2147483647) / 2147483647;
  while (!won(s) && s.moves > 0) { const m = who === 'careful' ? careful(s) : careless(s, random); if (!m || !swap(s, ...m)) throw new Error('stuck'); }
  return won(s) ? s.used : Infinity;
}
export const rate = (list: number[], moves: number) => list.filter(n => n <= moves).length / list.length;
