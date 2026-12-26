// Drawings as SVG text. Faces come from Good Fetch, so every cat looks like itself; the stretched-out bodies are drawn here. One square is 60 wide.
import { ICON as OLD, INK, catFace, line } from '../../good-fetch/src/art.ts';
import { KINDS, type Way } from './logic.ts';
export { INK, line };
export type Mood = 'head' | 'blep' | 'shut';
export const U = 60, NAMES = ['Midna', 'Toby', 'Lene', 'Cassian', 'Triscuit', 'Chego'], CREAM = '#fff6e4';
export const COAT = [{ fur: '#ab8f6c', mark: '#6b5440', tip: '#4d3b2d' }, { fur: '#cf7a35', mark: '#a85a22', tip: '#fff8ec' }, { fur: '#fdf8ef', mark: '#cf7f3d', tip: '#2f2b30' }, { fur: '#383034', mark: '#5b4f56', tip: '#6b5d65' }, { fur: '#8f8878', mark: '#625d51', tip: '#48443f' }, { fur: '#c39a63', mark: '#7d5c38', tip: '#5a4229' }];
export const face = (kind: number, mood: Mood = 'head') => catFace(KINDS[kind], mood);
/** The body as one line through the middle of every square, drawn thick: round at every end and corner. */
const spine = (cells: number[][]) => {
  const has = new Set(cells.map(String)); let d = '';
  for (const [x, y] of cells) { const cx = x * U + 30, cy = y * U + 30, r = has.has(`${x + 1},${y}`), b = has.has(`${x},${y + 1}`); d += `M${cx} ${cy}h.01`; if (r) d += `M${cx} ${cy}h${U}`; if (b) d += `M${cx} ${cy}v${U}`; }
  return d;
};
export const outline = (cells: number[][], width: number, colour: string) => `<path d="${spine(cells)}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const next = (a: number[], b: number[]) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1;
/** Four squares in a block would leave a hole between the thick lines: fill it. */
const middles = (cells: number[][], colour: string) => { const has = new Set(cells.map(String)); return cells.filter(([x, y]) => has.has(`${x + 1},${y}`) && has.has(`${x},${y + 1}`) && has.has(`${x + 1},${y + 1}`)).map(([x, y]) => `<rect x="${x * U + 28}" y="${y * U + 28}" width="64" height="64" fill="${colour}"/>`).join(''); };
/** cells: head first, tail last. A thin cream edge outside the ink keeps dark cats visible on every sky. */
export function longCat(kind: number, cells: number[][], way: Way = '', mood: Mood = 'head'): string {
  const { fur, mark, tip } = COAT[kind], [hx, hy] = cells[0], last = cells.at(-1)!, [tx, ty] = [last[0] * U, last[1] * U]; let marks = '';
  cells.forEach((a, i) => { for (const b of cells.slice(i + 1)) if (next(a, b)) { const flat = a[1] === b[1], mx = (a[0] + b[0]) * 30 + 30, my = (a[1] + b[1]) * 30 + 30; if (kind !== 2 && kind !== 3) marks += flat ? `M${mx - 5} ${my - 21}q-4 9 0 17M${mx + 7} ${my - 21}q-4 9 0 17` : `M${mx + 21} ${my - 5}q-9 -4 -17 0M${mx + 21} ${my + 7}q-9 -4 -17 0`; else if (kind === 3) marks += `M${mx - 6} ${my + 8}q6 7 12 0M${mx - 2} ${my - 12}q6 7 12 0`; } });
  const patches = kind === 2 ? cells.slice(1).map(([x, y], i) => `<path d="M${x * U + 14} ${y * U + 18}q14 -10 26 0q10 14 -4 24q-20 6 -24 -8z" fill="${i % 2 ? '#2f2b30' : '#cf7f3d'}"/>`).join('') : '';
  const curl = `M${tx + 16} ${ty + 46}Q${tx + 40} ${ty + 52} ${tx + 45} ${ty + 34}Q${tx + 46} ${ty + 20} ${tx + 33} ${ty + 21}`, end = `M${tx + 45} ${ty + 32}Q${tx + 46} ${ty + 20} ${tx + 33} ${ty + 21}`, tail = cells.length > 1 ? `<g class="tail"><path d="${curl}" fill="none" stroke="${INK}" stroke-width="13.500" stroke-linecap="round"/><path d="${curl}" fill="none" stroke="${fur}" stroke-width="9" stroke-linecap="round"/><path d="${end}" fill="none" stroke="${tip}" stroke-width="9" stroke-linecap="round"/></g>` : '';
  const at = `transform="translate(${hx * U} ${hy * U})"`, sign = way === 'static' ? `<g ${at}><path d="M7 22L1 15L8 12L3 4M53 22L59 15L52 12L57 4" ${line(5.5)} fill="none"/><path d="M7 22L1 15L8 12L3 4M53 22L59 15L52 12L57 4" stroke="#ffe14d" stroke-width="3" fill="none" stroke-linejoin="round" stroke-linecap="round"/></g>` : way === 'deep' ? `<g ${at}><circle cx="50" cy="11" r="11" fill="#dfe6ff" ${line(2.2)}/><path d="M46 7H54L46 15H54" ${line(2.6)} fill="none"/></g>` : '';
  return `${outline(cells, 58, CREAM)}${outline(cells, 54, INK)}${outline(cells, 48.5, fur)}${middles(cells, fur)}${marks && `<path d="${marks}" stroke="${mark}" stroke-width="4" stroke-linecap="round" fill="none"/>`}${patches}${tail}${face(kind, mood).replace('<svg', `<svg class="face" x="${hx * U + 3}" y="${hy * U + 2}" width="54" height="54"`)}${sign}`;
}
export const box = (cells: number[][]) => [Math.max(...cells.map(c => c[0])) * U + U, Math.max(...cells.map(c => c[1])) * U + U];
/** Things on the sill, in a square of 60. */
export const PLANT_ART = `<ellipse cx="30" cy="54" rx="18" ry="3.500" fill="#000" opacity=".18"/><path d="M30 36Q28 20 16 13M30 36Q30 16 31 6M30 36Q33 20 45 14M30 36Q22 26 10 27M30 36Q38 26 50 28" ${line(7)} fill="none"/><path d="M30 36Q28 20 16 13M30 36Q30 16 31 6M30 36Q33 20 45 14M30 36Q22 26 10 27M30 36Q38 26 50 28" stroke="#5fae5b" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M17 36H43L39 54H21Z" fill="#c9653f" ${line(2.6)}/><path d="M14 32H46V40H14Z" fill="#dd7c52" ${line(2.6)}/>`;
const tome = (y: number, c: string, dx: number) => `<rect x="${6 + dx}" y="${y}" width="42" height="17" rx="3" fill="${c}" ${line(2.6)}/><path d="M${43 + dx} ${y + 4}V${y + 13}" stroke="#fff6e4" stroke-width="5"/><path d="M${13 + dx} ${y + 1.5}V${y + 15.5}" stroke="#ffe08a" stroke-width="3"/>`;
export const bookArt = (n: number) => `<ellipse cx="30" cy="54" rx="24" ry="3.500" fill="#000" opacity=".18"/>${tome(36, '#4f78b8', 1)}${n > 1 ? tome(19, '#b8506a', 6) : ''}`;
const slant = (d: string, c: string, o: number, w: number) => `<path d="${d}" fill="${c}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" opacity="${o}"/>`, BEAM = 'M23 13H49L37 47H11Z';
/** Many faint layers, wide to narrow: a soft edge without a blur filter, which is slow on phones. */
const soft = (layers: [colour: string, opacity: number, width: number][]) => layers.map(l => slant(BEAM, ...l)).join('');
/** Sunlight falling on a square: the whole square is lit, with a slanted beam that fades out. No edge and no shadow, so that it reads as somewhere to lie. Things in the way (plants, books) have both. */
export const sun = (dark = false) => { const c = dark ? '#ffdf80' : '#ffc61a'; return `<g class="light"><rect x="1" y="1" width="58" height="58" rx="9" fill="${c}" opacity="${dark ? .4 : .5}"/>${soft([[c, .3, 22], [c, .35, 16], [dark ? '#ffeaa6' : '#ffd740', .45, 10], [dark ? '#fff2c4' : '#ffe677', .5, 4], ['#fff4b8', .45, 0]])}</g>`; };
/** The same light falling on the fur of whoever lies there. */
export const onFur = `<g class="light">${soft([['#ffb84d', .16, 20], ['#ffb84d', .24, 13], ['#ffc86e', .36, 6]])}<path d="M50 8l2.500 5.500l5.500 2.500l-5.500 2.500l-2.500 5.500l-2.500 -5.500l-5.500 -2.500l5.500 -2.500z" fill="#fff6c2" stroke="#b87400" stroke-width="1.500" stroke-linejoin="round"/></g>`;
/** Warm all through: what a patch turns into before it goes. */
export const warmed = `${sun()}<g class="hot">${slant(BEAM, '#ff6a2b', .45, 22)}${slant(BEAM, '#ff8a3c', .95, 10)}<path d="M30 42Q14 31 20 23Q26 18 30 26Q34 18 40 23Q46 31 30 42Z" fill="#fff3d0"/></g>`;
/** Squares that are not glass, in the wood of the frame: edges only where the glass begins, and a shadow below. */
export const walls = (list: number[]) => {
  const has = new Set(list), wood = (i: number, x: number, y: number) => x < 0 || y < 0 || x > 7 || y > 7 || has.has(i); let edge = '';
  for (const i of list) { const x = i % 8, y = Math.floor(i / 8), a = x * U, b = y * U; if (!wood(i - 8, x, y - 1)) edge += `M${a} ${b}h60`; if (!wood(i + 8, x, y + 1)) edge += `M${a} ${b + 60}h60`; if (!wood(i - 1, x - 1, y)) edge += `M${a} ${b}v60`; if (!wood(i + 1, x + 1, y)) edge += `M${a + 60} ${b}v60`; }
  return `<path d="${edge}" stroke="#2b2a33" stroke-width="13" stroke-linecap="round" opacity=".22" transform="translate(0 4)"/>${list.map(i => `<rect x="${i % 8 * U - .5}" y="${Math.floor(i / 8) * U - .5}" width="61" height="61" fill="#b98056"/><path d="M${i % 8 * U + 14} ${Math.floor(i / 8) * U}v60M${i % 8 * U + 44} ${Math.floor(i / 8) * U}v60" stroke="#a56f47" stroke-width="2.500"/>`).join('')}<path d="${edge}" stroke="#6b432b" stroke-width="5" stroke-linecap="round"/>`;
};
/** The way a patch goes: an arrow at its edge, and a first glow where it will be. */
export const arrow = ([x, y]: number[]) => `<g transform="translate(${30 + x * 25} ${30 + y * 25}) rotate(${Math.round(Math.atan2(y, x) * 180 / Math.PI)})"><path d="M-8 -9L5 0L-8 9" ${line(9)} fill="none"/><path d="M-8 -9L5 0L-8 9" stroke="#fff3b8" stroke-width="4.500" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`;
export const glow = `<rect x="5" y="5" width="50" height="50" rx="12" fill="#ffd740" opacity=".3"/>`;
/** A cat with one of these has to get up for it. */
export const bowl = `<g transform="translate(30 32)"><path d="M-14 -4Q-12 -13 0 -13Q12 -13 14 -4Z" fill="#8a5a3c" ${line(2.6)}/><path d="M-17 -4H17L13 11H-13Z" fill="#e8505b" ${line(2.6)}/><path d="M-5 4H5" stroke="#fff6e4" stroke-width="4" stroke-linecap="round"/></g>`;
export const curtain = (col: number) => { const x = col * U; return `<path d="M${x} -14H${x + U}V480H${x}Z" fill="#7a2f52" opacity=".3"/><path d="M${x + 5} -14V478M${x + 20} -14V478M${x + 40} -14V478M${x + 55} -14V478" stroke="#7a2f52" stroke-width="3" opacity=".45"/><path d="M${x - 5} -20H${x + 65}V8Q${x + 53} 18 ${x + 41.5} 8Q${x + 30} 18 ${x + 18.5} 8Q${x + 7} 18 ${x - 5} 8Z" fill="#b8506a" ${line(2.6)}/><path d="M${x + 18.5} -18V8M${x + 41.5} -18V8" ${line(1.8)}/>`; };
/** The sky over the day, top and bottom. */
const SKY = ['#ffd3b0 #fff0cf', '#bfe0f5 #fff1d2', '#9fd2f2 #e9f6fb', '#86c6ef #dff2fa', '#79bfee #d6eef9', '#7cc0ec #e3f1ee', '#8ac4e6 #f6ecd0', '#a5c3dc #ffdfae', '#d6b0c0 #ffc88c', '#b58fc4 #ffab84', '#7d7fbd #e39aa6', '#5d6fb0 #a58cc0', '#4e629f #7f86bd', '#46598f #6d7fb4'].map(s => s.split(' '));
export const sky = (hour: number) => SKY[Math.min(SKY.length, Math.max(1, hour)) - 1];
export const night = (hour: number) => hour >= 12;
export const skyDefs = (hour: number, id: string) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky(hour)[0]}"/><stop offset="1" stop-color="${sky(hour)[1]}"/></linearGradient>`;
/** What is behind the glass: sky and hills, and stars at night. No sun or moon: a round light behind the squares looked like a patch. Box 0 0 480 480. */
export function outside(hour: number, id: string): string {
  const dark = night(hour), hill = dark ? ['#5870a0', '#4b628f'] : hour > 8 ? ['#c79a94', '#a98292'] : ['#b4d9b0', '#97c79c'];
  return `<rect width="480" height="480" fill="url(#${id})"/>${dark ? Array.from({ length: 22 }, (_, i) => `<circle cx="${(i * 97 + 31) % 480}" cy="${(i * i * 23 + 17) % 300}" r="${(1.4 + i % 3 * .6).toFixed(1)}" fill="#fff" opacity=".8"/>`).join('') : ''}
  <path d="M0 400Q120 340 250 392T480 366V480H0Z" fill="${hill[0]}"/><path d="M0 446Q150 400 290 436T480 420V480H0Z" fill="${hill[1]}"/>`;
}
export const BIRD = `<path class="wing" d="M0 0Q-9 -14 -22 -9Q-12 -4 -7 3Z" fill="#4a5470"/><path d="M-14 4Q-2 -5 10 0L18 2L10 5Q0 10 -14 4L-24 7Z" fill="#5c6888"/><circle cx="9" cy="1" r="1.300" fill="#fff"/>`;
const icon = (d: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICON = { ...OLD, undo: icon('<path d="M9 6L4 11L9 16M4 11H14Q20 11 20 17V19"/>') };
export const picture = (cells: number[][], kind: number, way: Way = '', mood: Mood = 'head') => { const [w, h] = box(cells); return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${longCat(kind, cells, way, mood)}</svg>`; };
export const square = (art: string) => `<svg viewBox="0 0 60 60" aria-hidden="true">${art}</svg>`;
