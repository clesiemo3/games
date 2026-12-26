// Little cross stitch pictures for the long sampler that keeps growing after the ending. Drawn for this game.
import { C, pixels, INK } from './art.ts';
export const MOTIFS: { name: string; rows: string[] }[] = [
  { name: 'The Captain Crab', rows: ['r.......r', 'rr.....rr', '.r.k.k.r.', '..rrrrr..', '.rrrrrrr.', 'rrrrrrrrr', '.rrrrrrr.', 'r.r...r.r'] },
  { name: 'Teacup', rows: ['..w..w...', '...w..w..', '.ttttttt.', '.tttttttt', '.ttwwtt.t', '.tttttttt', '..ttttt..', '.yyyyyyy.'] },
  { name: 'The Ferry', rows: ['....y....', '....yy...', '....yyy..', '....k....', 'rrrrrrrrr', '.rrwrwrr.', '..rrrrr..', 'nn.nnn.nn'] },
  { name: 'Lene', rows: ['k.....o..', 'kk...oo..', 'kkwwwoo..', 'kkwwwoo.k', 'wwwpwww.k', '.wwwww.wk', '.wwwwwwww', '.w.w.w.w.'] },
  { name: 'An Open Book', rows: ['.........', 'www...www', 'wwwwwwwww', 'wnnwrwnnw', 'wwwwrwwww', 'wnnwrwnnw', 'wwwwrwwww', 'bbbbbbbbb'] },
  { name: 'Red Mushroom', rows: ['...rrr...', '.rrwrrrr.', 'rrrrrrwrr', 'rwrrrrrrr', '...www...', '...www...', 's..www..s', 'sssssssss'] },
  { name: 'Sunflower', rows: ['..yy.yy..', '.yybbbyy.', '.ybbbbby.', '.yybbbyy.', '..yy.yy..', '....s....', '.ss.s.ss.', '..sssss..'] },
  { name: 'Little House', rows: ['....r..k.', '...rrr.k.', '..rrrrrr.', '.rrrrrrr.', '..wwwww..', '..wnwbw..', '..wwwbw..', 'sssssssss'] },
  { name: 'Post Bird', rows: ['...nn....', '..nknn...', 'yynnnn..n', '..nnnnnnn', '.wwwnnnn.', '.wrwnnn..', '.www.y...', '....yy...'] },
  { name: 'Strawberry', rows: ['...ss....', '.sssssss.', '..rrsrr..', '.rrrrrrr.', '.ryrryrr.', '.rrrrrrr.', '..rryrr..', '...rrr...'] },
  { name: 'Night Shift Moon', rows: ['...yyy..w', '..yyy....', '.yyy..w..', '.yyy.....', '.yyy....w', '..yyy....', '...yyyy..', 'w...yy...'] },
  { name: 'Rainbow Bridge', rows: ['...rrr...', '.rrooorr.', 'rrooyoorr', 'royysyyor', 'oys...syo', 'ys.....sy', 's.......s', 'nnnnnnnnn'] },
  { name: 'The Lamp House', rows: ['y..rrr..y', '.y.yky.y.', '...www...', '...rrr...', '...www...', '...rrr...', '..wwkww..', 'sssssssss'] },
  { name: 'One of the Sheep', rows: ['..www....', '.wwwwwwkk', 'wwwwwwwkk', 'wwwwwwww.', '.wwwwww..', '..k..k...', '..k..k...', 'sssssssss'] },
  { name: 'Watering Can', rows: ['....nnn..', 'n...n..n.', 'nn.nnnnn.', '.nnnnnnnn', '..nnnnnnn', '...nnnnn.', '...nnnnn.', '.........'] },
  { name: 'Bee', rows: ['...ww.ww.', '...ww.ww.', '....www..', '.kykykyk.', 'kkykykykk', '.kykykyk.', '.........', '..y...y..'] },
  { name: 'Clock Key', rows: ['.yyy.yyy.', 'yy.yyy.yy', 'yy.yyy.yy', '.yyy.yyy.', '....y....', '....y....', '....yyy..', '....yyy..'] },
  { name: 'One Mitten', rows: ['..rrrr...', '.rrrrrr..', '.rwrrwr..', '.rrrrrr.r', '.rwrrwrrr', '.rrrrrrr.', '.rrrrrr..', '.wwwwww..'] },
  { name: 'The Round Goldfish', rows: ['..o......', '..ooooo.o', '.oooooooo', 'okoooooo.', 'oooooooo.', '.oooooooo', '..ooooo.o', '...o.....'] },
  { name: 'Kettle', rows: ['...kkk...', '..k...k..', '.tttttt.t', 'tttttttt.', 'ttwttttt.', 'ttttttt..', '.ttttt...', 'rryryryrr'] },
];
const KEY: Record<string, string> = { r: C.rust, t: C.teal, y: C.gold, n: C.navy, s: '#7d9f66', w: '#b9a78c', k: INK, o: '#dd8645', p: C.rose, b: C.dark };
/** One picture on cloth. `part` from 0 to 1 says how much is stitched; the rest shows as faint dots, like a chart. */
export function motif(which: number, part = 1) {
  const all = pixels(MOTIFS[which % MOTIFS.length].rows), cut = Math.round(all.length * part);
  const holes = all.slice(cut).map(([x, y]) => `<circle cx="${x * 8 + 12}" cy="${y * 8 + 12}" r="1.100" fill="#b9a78c"/>`).join('');
  const done = all.slice(0, cut).map(([x, y, c]) => `<path d="M${x * 8 + 9} ${y * 8 + 9}l6 6m0 -6l-6 6" stroke="${KEY[c]}" stroke-width="2.700" stroke-linecap="round"/>`).join('');
  return `<svg viewBox="0 0 88 80" aria-hidden="true"><rect x="1.500" y="1.500" width="85" height="77" rx="5" fill="${C.cream}" stroke="${INK}" stroke-width="2"/><rect x="5" y="5" width="78" height="70" rx="3" fill="none" stroke="${C.rust}" stroke-width="1.200" stroke-dasharray="3 3"/>${holes}${done}</svg>`;
}
