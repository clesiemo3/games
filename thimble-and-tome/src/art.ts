// Pictures of every item, as SVG text in a 64 by 64 box. No page access here, so tests and scripts can use it.
import type { Kind } from './items.ts';
export const INK = '#432f3f';
export const C = { cream: '#fdf3df', paper: '#f6e3bd', rust: '#cf5b41', teal: '#2f8580', gold: '#eab040', rose: '#ea949c', sage: '#93b57c', navy: '#465a8c', plum: '#8a5a86', wood: '#b67a48', dark: '#7c4d30', sky: '#a9d3d8' };
export const L = `stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"`;
const l = `fill="none" stroke-linecap="round" stroke-linejoin="round"`;
export const p = (d: string, fill = 'none', more = L) => `<path d="${d}" fill="${fill}" ${more}/>`;
export const line = (d: string, color: string, w = 2) => `<path d="${d}" ${l} stroke="${color}" stroke-width="${w}"/>`;
export const box = (x: number, y: number, w: number, h: number, r: number, fill: string, more = L) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
export const ring = (x: number, y: number, r: number, fill: string, more = L) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
export const oval = (x: number, y: number, a: number, b: number, fill: string, more = L) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${fill}" ${more}/>`;
export const g = (x: number, y: number, s: number, inner: string, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">${inner}</g>`;
const shine = (d: string, w = 2.4) => line(d, '#fff', w).replace('/>', ' opacity=".55"/>');
const ground = (w = 24, y = 58) => `<ellipse cx="32" cy="${y}" rx="${w}" ry="3.6" fill="${INK}" opacity=".16"/>`;

/** Small parts, centred on 0,0. */
export const spool = (c: string) => box(-9, -12, 18, 5, 2, C.wood) + box(-7, -7, 14, 14, 1, c) + line('M-6 -3.500L6 -5M-6 .5L6 -1M-6 4.500L6 3', '#fff', 1.3).replace('/>', ' opacity=".6"/>') + box(-9, 7, 18, 5, 2, C.wood);
const button = (c: string, r = 10, holes = 4) => ring(0, 0, r, c) + `<circle r="${r * 0.68}" fill="none" stroke="#fff" stroke-width="1.500" opacity=".6"/>` +
  (holes === 4 ? [[-1, -1], [1, -1], [-1, 1], [1, 1]] : [[-1, 0], [1, 0]]).map(([x, y]) => `<circle cx="${x * r * 0.26}" cy="${y * r * 0.26}" r="${r * 0.13}" fill="${INK}"/>`).join('');
const skein = (c: string, dark: string) => box(-7, -20, 14, 40, 7, c) + line('M-3 -14V14M0 -16V16M3 -14V14', dark, 1.2) + box(-8.5, -13, 17, 7, 1.5, C.cream) + box(-8.5, 5, 17, 9, 1.5, C.cream);
export const book = (c: string, w = 9, h = 34) => box(-w / 2, -h / 2, w, h, 1.5, c) + line(`M${-w / 2 + 1.6} ${-h / 2 + 6}H${w / 2 - 1.6}M${-w / 2 + 1.6} ${h / 2 - 6}H${w / 2 - 1.6}`, C.gold, 1.8);
const flat = (c: string, w: number, h = 9) => box(-w / 2, -h / 2, w, h, 2.5, c) + box(w / 2 - 9, -h / 2 + 2, 9, h - 4, 0, C.cream, `stroke="${INK}" stroke-width="1.300"`) + line(`M${-w / 2 + 6} ${-h / 2 + 2}V${h / 2 - 2}M${-w / 2 + 10} ${-h / 2 + 2}V${h / 2 - 2}`, c === C.gold ? C.rust : C.gold, 1.8);
const envelope = (c: string, seal = C.rust) => box(-20, -13, 40, 26, 2, c) + p('M-20 -11L0 4L20 -11') + (seal ? ring(0, 3, 4.6, seal) : '');
const cross = (cells: [number, number][], c: string, s = 3) => `<path d="${cells.map(([x, y]) => `M${x * s} ${y * s}l${s * 0.8} ${s * 0.8}m0 ${-s * 0.8}l${-s * 0.8} ${s * 0.8}`).join('')}" fill="none" stroke="${c}" stroke-width="${s * 0.42}" stroke-linecap="round"/>`;
export const pixels = (rows: string[]) => rows.flatMap((r, y) => [...r].flatMap((c, x) => (c === '.' || c === ' ' ? [] : [[x, y, c] as [number, number, string]])));
export const stitched = (rows: string[], key: Record<string, string>, x: number, y: number, s: number) => g(x - rows[0].length * s / 2, y - rows.length * s / 2, 1,
  Object.keys(key).map(k => cross(pixels(rows).filter(c => c[2] === k).map(c => [c[0], c[1]]), key[k], s)).join(''));
const HEART = ['.rr.rr.', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'];
const FLOWER = ['..rrr..', '.rrgrr.', '.rgggr.', '.rrgrr.', '..rrr..', 's..s..s', '.s.s.s.', '..sss..', '...s...'];
const hoop = (r: number, inside: string) => box(28, 1, 8, 7, 2, C.gold) + ring(32, 34, r, C.wood) + ring(32, 34, r - 4.5, C.cream) + inside;
export const quilt = (x: number, y: number, n: number, s: number) => { const cs = [C.rust, C.cream, C.teal, C.gold, C.rose, C.sage, C.navy]; let out = '';
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const c = cs[(i * 2 + j * 3) % 7]; out += `<rect x="${x + i * s}" y="${y + j * s}" width="${s}" height="${s}" fill="${c}"/><path d="M${x + i * s} ${y + j * s}h${s}l${-s} ${s}z" fill="${cs[(i * 2 + j * 3 + 2) % 7]}"/>`; } return out; };
const wheels = ring(17, 55, 4.5, INK) + ring(47, 55, 4.5, INK) + ring(17, 55, 1.4, C.gold, '') + ring(47, 55, 1.4, C.gold, '');
export const machine = (c: string, d: string) => ground(27) + box(5, 47, 54, 10, 3, C.wood) + p('M10 47V41H54V47Z', c) + p('M42 41V25H22V30H12V17Q12 13 16 13H50Q54 13 54 17V41Z', c) + line('M17 30V39', '#6d6470', 2.6) + line('M17 38V42', INK, 1.6) + ring(53, 24, 6, C.gold) + ring(53, 24, 1.6, INK, '') + g(29, 8, 0.55, spool(d)) + line('M25 8Q17 9 17 17', d, 1.5) + shine('M17 17H40');
const typewriter = (c: string) => ground(26) + box(17, 3, 30, 22, 1.5, C.cream) + line('M22 9H42M22 14H38', '#a08d8d', 1.8) + box(8, 20, 48, 8, 4, INK) + box(4, 21, 6, 6, 2, C.gold) + box(54, 21, 6, 6, 2, C.gold) + p('M12 28H52L58 53Q58 57 54 57H10Q6 57 6 53Z', c) +
  [0, 1, 2].map(r => [0, 1, 2, 3, 4, 5].map(k => `<circle cx="${17 - r * 1.300 + k * (6 + r * 0.500)}" cy="${35 + r * 6.800}" r="2.500" fill="${C.cream}" stroke="${INK}" stroke-width="1.200"/>`).join('')).join('');
const extra = (n: number) => (n < 2 ? '' : g(53, 12, n === 2 ? 0.8 : 1, `<path d="M0 -10L2.900 -3.500L10 -2.800L4.700 2L6.200 9L0 5.400L-6.200 9L-4.700 2L-10 -2.800L-2.900 -3.500Z" fill="${n === 2 ? C.gold : '#fff2b8'}" ${L}/>`));

const DRAW: Record<Kind, (() => string)[]> = {
  thread: [
    () => line('M14 44C20 20 32 24 31 34S20 44 26 47S50 40 47 18', INK, 7) + line('M14 44C20 20 32 24 31 34S20 44 26 47S50 40 47 18', C.rust, 3.6),
    () => ground(17, 54) + p('M18 13L25 19L32 13L39 19L46 13V51L39 45L32 51L25 45L18 51Z', C.paper) + box(15, 24, 34, 16, 3, C.rust) + line('M17 28H47M17 32H47M17 36H47', '#fff', 1.2).replace('/>', ' opacity=".55"/>') + line('M47 36Q55 40 50 49', C.rust, 2.4),
    () => ground(17) + g(32, 33, 1.85, spool(C.rust)),
    () => ground(26) + g(32, 20, 1.15, spool(C.gold)) + g(18, 43, 1.15, spool(C.rust)) + g(46, 43, 1.15, spool(C.teal)),
    () => ground(27) + p('M8 26L14 8H50L56 26Z', C.sage) + p('M19 14H45L48 21H16Z', C.cream, `stroke="${INK}" stroke-width="1.300"`) + box(6, 26, 52, 30, 4, C.sage) + box(11, 31, 42, 20, 2, C.dark, `stroke="${INK}" stroke-width="1.300"`) + [C.rust, C.gold, C.teal, C.rose].map((c, i) => g(17 + i * 10, 41, 0.66, spool(c))).join(''),
    () => ground(26) + box(7, 5, 50, 52, 4, C.wood) + box(11, 9, 42, 44, 2, C.paper, `stroke="${INK}" stroke-width="1.300"`) + [0, 1, 2].map(r => [0, 1, 2].map(k => g(19 + k * 13, 17 + r * 14, 0.52, spool([C.rust, C.gold, C.teal, C.rose, C.navy, C.sage, C.plum, C.gold, C.rust][r * 3 + k]))).join('')).join(''),
    () => ground(28, 60) + p('M5 14Q32 -6 59 14V20H5Z', C.gold) + ring(32, 11, 4, C.rust) + box(6, 18, 52, 40, 2, C.dark) + ['#cf5b41', '#e98a45', '#eab040', '#93b57c', '#2f8580', '#465a8c', '#8a5a86'].map((c, i) => box(9 + i * 6.700, 21, 5.600, 10, 1, c, `stroke="${INK}" stroke-width="1"`) + box(9 + i * 6.700, 33, 5.600, 10, 1, ['#8a5a86', '#465a8c', '#2f8580', '#93b57c', '#eab040', '#e98a45', '#cf5b41'][i], `stroke="${INK}" stroke-width="1"`)).join('') + box(9, 46, 22, 9, 1.5, C.wood) + box(33, 46, 22, 9, 1.5, C.wood) + ring(20, 50.500, 1.6, C.gold, '') + ring(44, 50.500, 1.6, C.gold, ''),
  ],
  button: [
    () => ground(12, 50) + g(32, 34, 1.35, button(C.teal, 10, 2)),
    () => ground(20, 53) + g(23, 26, 1.35, button(C.rose)) + g(42, 41, 1.25, button(C.teal, 10, 2)),
    () => ground(18) + box(14, 5, 36, 52, 3, C.paper) + ring(32, 11, 2.2, INK, '') + [0, 1].map(r => [0, 1].map(k => g(24 + k * 16, 24 + r * 17, 0.72, button([C.rust, C.gold, C.teal, C.rose][r * 2 + k]))).join('')).join('') + line('M21 52H43', C.rust, 2),
    () => ground(16) + box(20, 8, 24, 9, 3, C.rust) + p('M22 17H42Q49 21 49 29V51Q49 57 43 57H21Q15 57 15 51V29Q15 21 22 17Z', '#dff0ee') + [[23, 50, C.rust], [34, 51, C.gold], [43, 48, C.teal], [28, 41, C.rose], [39, 40, C.navy]].map(([x, y, c]) => g(x as number, y as number, 0.56, button(c as string, 10, 2))).join('') + shine('M20 28V38'),
    () => ground(26) + p('M12 15Q32 2 52 15Z', C.gold) + ring(32, 6, 4, C.gold) + box(10, 14, 44, 8, 3, C.gold) + p('M13 22H51Q58 28 58 36V48Q58 57 49 57H15Q6 57 6 48V36Q6 28 13 22Z', '#dff0ee') + [[15, 49, C.rust], [27, 51, C.gold], [39, 50, C.teal], [50, 48, C.rose], [20, 39, C.navy], [32, 40, C.rose], [44, 38, C.sage], [27, 30, C.teal], [38, 29, C.rust]].map(([x, y, c], i) => g(x as number, y as number, 0.58, button(c as string, 10, i % 2 ? 2 : 4))).join('') + shine('M12 34V44', 3),
    () => ground(28, 60) + box(5, 3, 54, 55, 4, C.wood) + [0, 1, 2].map(r => [0, 1].map(k => box(9 + k * 24, 8 + r * 16, 22, 13, 2, C.paper) + g(20 + k * 24, 14.500 + r * 16, 0.52, button([C.rust, C.teal, C.gold, C.rose, C.navy, C.sage][r * 2 + k]))).join('')).join('') + line('M9 58V61M55 58V61', INK, 4),
  ],
  notion: [
    () => line('M44 16L18 49', INK, 5) + line('M44 16L18 49', '#d5dbe2', 2) + ring(45, 15, 7, C.rust) + shine('M42 12L44 11'),
    () => ground(20) + p('M12 40Q8 24 32 22Q56 24 52 40Q50 55 32 55Q14 55 12 40Z', C.rust) + line('M32 23Q28 38 32 55M14 33Q30 42 50 33', '#fff', 1.4).replace('/>', ' opacity=".5"/>') + p('M32 23Q24 14 19 21Q26 27 32 23Q38 14 45 21Q38 27 32 23Z', C.sage) + [[20, 9, C.gold, 23, 27], [33, 5, C.sky, 33, 22], [46, 10, C.rose, 42, 27]].map(([x, y, c, a, b]) => line(`M${x} ${y}L${a} ${b}`, INK, 1.8) + ring(x as number, y as number, 3.6, c as string)).join(''),
    () => ground(18) + p('M27 34L42 5Q46 12 37 36Z', '#dfe5ea') + p('M37 34L22 5Q18 12 27 36Z', '#f4f7f9') + `<circle cx="20" cy="47" r="8" fill="none" stroke="${INK}" stroke-width="7.500"/><circle cx="44" cy="47" r="8" fill="none" stroke="${INK}" stroke-width="7.500"/>` + line('M27 41L37 31M37 41L27 31', INK, 6) + `<circle cx="20" cy="47" r="8" fill="none" stroke="${C.teal}" stroke-width="3.600"/><circle cx="44" cy="47" r="8" fill="none" stroke="${C.teal}" stroke-width="3.600"/>` + ring(32, 35, 2.4, C.gold),
    () => ground(27) + g(17, 21, 0.72, spool(C.rust)) + line('M31 27L36 7M42 27L46 11', INK, 2) + ring(36, 7, 3.4, C.gold) + ring(46, 11, 3.4, C.rose) + p('M7 26H57V50Q57 57 50 57H14Q7 57 7 50Z', C.navy) + box(4, 23, 56, 8, 3, C.sky) + g(32, 44, 0.8, button(C.cream)) + line('M13 38V49M51 38V49', C.sky, 2),
    () => machine(C.teal, C.rust),
    () => machine(C.rust, C.teal) + g(40, 34, 0.9, '<path d="M0 -4C4 -10 11 -3 0 5C-11 -3 -4 -10 0 -4Z" fill="#fff2b8"/>') + extra(2),
  ],
  fabric: [
    () => ground(16, 51) + p('M17 20L23 17L27 20L33 16L38 20L45 17L48 24L45 30L49 37L45 47L37 45L31 49L25 46L18 48L16 40L19 33L15 27Z', C.rose) + `<g fill="#fff" opacity=".8"><circle cx="25" cy="27" r="2"/><circle cx="37" cy="27" r="2"/><circle cx="31" cy="35" r="2"/><circle cx="24" cy="41" r="2"/><circle cx="40" cy="38" r="2"/></g>`,
    () => ground(20, 53) + p('M11 30L32 18L53 30V38L32 52L11 38Z', C.teal) + p('M11 30L32 18L53 30L32 43Z', '#4fa39c') + line('M32 43V51', INK, 2) + line('M22 24L43 36M27 21L48 33', C.cream, 1.6),
    () => ground(24) + [[C.navy, 44], [C.gold, 33], [C.rose, 22], [C.sage, 11]].map(([c, y]) => box(9, y as number, 46, 12, 5, c as string) + line(`M15 ${(y as number) + 6}H49`, '#fff', 1.3).replace('/>', ' opacity=".6"/>')).join(''),
    () => ground(26) + g(0, 0, 1, p('M12 38L42 8Q52 6 56 18L27 49Z', C.rust) + line('M20 38L45 13M27 42L52 17', C.cream, 2) + p('M27 49L56 18L58 38Q48 46 44 56Q36 56 27 49Z', '#e4775c') + ring(20, 44, 9.5, C.rust) + ring(20, 44, 6, '#e4775c', `stroke="${INK}" stroke-width="1.300"`) + ring(20, 44, 2.6, C.paper)),
    () => ground(25) + p('M9 13Q32 19 55 13Q50 34 55 55Q32 50 9 55Q14 34 9 13Z', C.gold) + line('M14 18Q32 23 50 18M14 50Q32 46 50 50', C.cream, 1.8) + g(32, 34, 1, button(C.rust, 6, 2)) + line('M32 27V22M32 41V46M25 34H19M39 34H45', C.dark, 1.6) + ring(9, 13, 3.4, C.rust) + ring(55, 13, 3.4, C.rust) + ring(9, 55, 3.4, C.rust) + ring(55, 55, 3.4, C.rust),
    () => ground(22, 60) + p('M23 5Q32 13 41 5L52 15L45 23L42 20V28L56 56Q32 63 8 56L22 28V20L19 23L12 15Z', C.navy) + p('M22 27H42V31H22Z', C.gold) + `<g fill="${C.cream}"><circle cx="24" cy="40" r="2"/><circle cx="34" cy="37" r="2"/><circle cx="43" cy="44" r="2"/><circle cx="19" cy="50" r="2"/><circle cx="31" cy="48" r="2"/><circle cx="44" cy="54" r="2"/></g>` + line('M23 6Q32 16 41 6', C.cream, 2.4),
    () => ground(29, 60) + `<clipPath id="q"><path d="M5 9Q32 3 59 9L61 55Q32 61 3 55Z"/></clipPath><g clip-path="url(#q)">${quilt(2, 3, 5, 12)}</g>` + p('M5 9Q32 3 59 9L61 55Q32 61 3 55Z') + p('M39 56L61 38L61 55Q52 58 39 56Z', C.cream),
  ],
  floss: [
    () => ground(9, 57) + g(32, 33, 1.05, skein(C.rose, '#c96f7b')),
    () => ground(16, 57) + g(23, 33, 1.02, skein(C.teal, '#1f625e'), -9) + g(41, 33, 1.02, skein(C.gold, '#c08520'), 9),
    () => ground(20) + box(12, 6, 40, 50, 4, C.cream) + [C.rust, C.gold, C.sage, C.teal, C.plum].map((c, i) => `<circle cx="18" cy="${13 + i * 9}" r="2" fill="${INK}"/>` + line(`M18 ${13 + i * 9}Q32 ${8 + i * 9} 47 ${13 + i * 9}`, INK, 5.500) + line(`M18 ${13 + i * 9}Q32 ${8 + i * 9} 47 ${13 + i * 9}`, c, 3.200)).join(''),
    () => ground(24) + p('M8 13L50 9L54 52L11 56Z', C.cream) + `<path d="M15 13L18 55M23 12L26 54M31 11L34 54M39 10L42 53M9 21L51 17M10 30L52 26M10 39L53 35M11 48L53 44" stroke="#d9c49a" stroke-width="1.100"/>` + g(16, 25, 1, cross([[0, 0], [1, 0], [2, 0], [0, 1], [1, 1]], C.rust, 5)) + line('M32 33Q40 45 46 33', C.rust, 2.2) + line('M46 33L57 14', INK, 4.5) + line('M46 33L57 14', '#e6ebef', 2),
    () => ground(20) + hoop(22, stitched(['.rr.r', 'rrrr.', 'rr...', '.r...'], { r: C.rust }, 30, 32, 4) + line('M34 38Q42 47 50 40', C.rust, 1.8)),
    () => ground(21, 60) + hoop(25, stitched(HEART, { r: C.rust }, 32, 35, 4.3)),
    () => ground(22, 61) + hoop(27, stitched(FLOWER, { r: C.rose, g: C.gold, s: C.sage }, 32, 34.500, 3.900)) + g(12, 54, 0.7, p('M0 0Q-9 -9 -10 2Q-9 9 0 2Q9 9 10 2Q9 -9 0 0Z', C.rust)),
    () => ground(28, 61) + box(4, 3, 56, 56, 3, C.gold) + box(9, 8, 46, 46, 1, C.dark) + box(12, 11, 40, 40, 1, C.cream, '') +
      stitched(['b.b.b.b.b.b.b', '.............', '..rr.....g...', '.rrrr...ggg..', '.ryyr....g...', '.ryyr..s.s.s.', '..........s..', 'ssssssssssss.', '.............', 'b.b.b.b.b.b.b'], { b: C.teal, r: C.rust, y: C.gold, g: C.rose, s: C.sage }, 32, 31, 2.9),
  ],
  book: [
    () => ground(14, 55) + g(32, 32, 1, p('M-14 -19H8L14 -13V19H-14Z', C.cream) + p('M8 -19V-13H14', C.paper) + line('M-8 -9H4M-8 -3H8M-8 3H8M-8 9H3', '#b39a86', 2), -7),
    () => ground(19, 56) + g(30, 33, 1, box(-15, -20, 30, 40, 1.5, C.paper), -13) + g(32, 33, 1, box(-15, -20, 30, 40, 1.5, C.paper), 0) + g(35, 33, 1, box(-15, -20, 30, 40, 1.5, C.cream) + line('M-9 -11H9M-9 -5H9M-9 1H9M-9 7H4', '#b39a86', 2), 11) + p('M41 11V5Q41 2 38 2Q35 2 35 5V15', 'none', `stroke="${C.navy}" stroke-width="2.200" stroke-linecap="round"`),
    () => ground(18, 57) + p('M15 9H45Q49 9 49 13V52H15Z', C.sage) + box(21, 16, 21, 13, 1.5, C.cream) + line('M25 21H38M25 25H34', '#b39a86', 1.7) + line('M15 17H18.500M15 30H18.500M15 43H18.500', INK, 2.6) + p('M15 52H49V48', 'none') + line('M23 40H41M23 45H36', '#fff', 1.6).replace('/>', ' opacity=".6"/>'),
    () => ground(21, 60) + p('M12 12Q12 6 18 6H50V50H18Q12 50 12 56Z', C.rust) + p('M50 50H18Q12 50 12 54Q12 59 18 59H50V55Q47 54.500 50 50Z', C.cream) + line('M18 54.500H46', '#cdb692', 1.4) + box(22, 14, 21, 25, 2, 'none', `stroke="${C.gold}" stroke-width="2"`) + g(32.500, 26, 0.9, `<path d="M0 -5C5 -12 13 -3 0 7C-13 -3 -5 -12 0 -5Z" fill="${C.gold}"/>`),
    () => ground(20) + g(23, 32, 1.35, book(C.teal, 13, 36)) + g(43, 33, 1.3, book(C.rust, 12, 34), 11),
    () => ground(26, 60) + g(31, 53, 1, flat(C.navy, 50, 11)) + g(33, 42, 1, flat(C.rust, 44, 11)) + g(30, 31, 1, flat(C.gold, 46, 11)) + g(33, 20, 1, flat(C.teal, 38, 11)) + g(32, 10, 1, flat(C.rose, 32, 9), -4),
    () => ground(29, 57) + [[C.rust, 11, 34], [C.teal, 20, 40], [C.gold, 29, 30], [C.navy, 38, 37]].map(([c, x, h]) => g(x as number, 48 - (h as number) / 2, 1, book(c as string, 9, h as number))).join('') + g(50, 31, 1, book(C.rose, 9, 34), 13) + box(3, 48, 58, 7, 2, C.wood) + p('M10 55V61L17 55ZM54 55V61L47 55Z', C.dark),
    () => ground(30, 61) + p('M4 10Q32 -5 60 10V14H4Z', C.wood) + box(5, 12, 54, 48, 2, C.dark) + [0, 1, 2].map(r => { const y = 16 + r * 14.500; return `<rect x="9" y="${y}" width="46" height="12" fill="#53322a"/>` + [C.rust, C.teal, C.gold, C.navy, C.rose, C.sage, C.plum, C.rust].map((_, i, a) => { const h = 8 + ((i * 7 + r * 5) % 4); return `<rect x="${10 + i * 5.600}" y="${y + 12 - h}" width="4.800" height="${h}" rx=".6" fill="${a[(i * 3 + r * 2) % 8]}" stroke="${INK}" stroke-width=".9"/>`; }).join(''); }).join('') + ring(32, 7, 3, C.gold),
  ],
  ink: [
    () => ground(15, 50) + g(32, 33, 1, box(-10, -5, 22, 10, 0, C.gold) + p('M12 -5L22 0L12 5Z', C.paper) + p('M18.500 -1.800L22 0L18.500 1.800Z', INK) + box(-14, -5, 5, 10, 0, '#cfd6dc') + box(-21, -5, 8, 10, 3, C.rose) + line('M-9 0H12', '#c08520', 1.4), 35),
    () => ground(17, 55) + g(31, 33, 1, box(-22, -5.500, 25, 11, 5, C.navy) + box(2, -4.500, 10, 9, 1, C.gold) + p('M12 -4L24 0L12 4Z', '#e6ebef') + line('M14 0H22', INK, 1.4) + line('M-19 -8.500H-5', C.gold, 3) + shine('M-17 -1.500H-2', 2), 48),
    () => ground(20) + p('M34 36Q38 14 57 4Q59 22 42 34L36 42Z', C.cream) + line('M35 41Q42 22 55 8M43 26L50 25M46 19L53 17', INK, 1.5) + box(19, 25, 20, 9, 2, C.gold) + p('M20 34H38Q48 40 48 48Q48 57 41 57H17Q10 57 10 48Q10 40 20 34Z', C.navy) + box(17, 43, 24, 8, 1, C.cream) + shine('M16 41Q19 38 23 37'),
    () => ground(27) + p('M9 27L13 8H51L55 27Z', C.wood) + p('M17 13H47L49 23H15Z', C.rust, `stroke="${INK}" stroke-width="1.300"`) + p('M6 36L10 26H54L58 36V52Q58 57 53 57H11Q6 57 6 52Z', C.wood) + p('M11 35L14 29H50L53 35Z', C.cream) + line('M19 32H42', '#a08d8d', 1.6) + box(12, 41, 40, 11, 2, C.dark) + ring(32, 46.500, 2.6, C.gold) + g(46, 29, 0.6, box(-6, -6, 12, 10, 2, C.navy)),
    () => typewriter(C.sage),
    () => typewriter(C.rust) + line('M11 52H53', C.gold, 2.4) + extra(2),
  ],
  letter: [
    () => ground(14, 52) + g(32, 32, 1, p('M-15 -15H15V9L9 15H-15Z', '#fbe08a') + p('M9 15V9H15', C.gold) + line('M-9 -7H8M-9 -1H5M-9 5H2', INK, 1.8), 6),
    () => ground(22, 53) + g(32, 32, 1, box(-22, -15, 44, 30, 2, C.cream) + line('M1 -10V10', '#b39a86', 1.6) + `<rect x="-18" y="-10" width="16" height="20" fill="${C.sky}"/><path d="M-18 10V3Q-13 -3 -9 3T-2 1V10Z" fill="${C.teal}"/><circle cx="-7" cy="-5" r="2.600" fill="${C.gold}"/>` + box(11, -11, 8, 9, 0, C.rust, `stroke="${INK}" stroke-width="1.200"`) + line('M6 4H18M6 9H15', '#b39a86', 1.7), -5),
    () => ground(22, 53) + g(32, 33, 1.12, envelope(C.cream)),
    () => ground(25, 58) + g(34, 21, 1.05, envelope(C.rose, ''), 5) + g(30, 30, 1.05, envelope(C.sky, ''), -4) + g(32, 41, 1.12, envelope(C.cream, '')) + box(28, 26.500, 7, 29, 0, C.rust) + p('M32 41Q20 31 20 41Q21 48 32 41Q44 31 44 41Q43 48 32 41Z', C.rust) + ring(32, 41, 3, C.gold),
    () => ground(18, 61) + box(13, 53, 38, 7, 2, INK) + p('M15 53V18Q15 5 32 5Q49 5 49 18V53Z', C.rust) + box(11, 15, 42, 6, 3, '#e4775c') + box(20, 25, 24, 5, 2.5, INK) + box(22, 35, 20, 13, 1.5, C.cream) + line('M26 40H38M26 44H34', '#a08d8d', 1.6) + shine('M20 12Q24 9 29 8.500'),
    () => ground(27, 60) + line('M12 30Q14 2 32 2T52 30', INK, 6.5) + line('M12 30Q14 2 32 2T52 30', C.wood, 3) + g(21, 19, 0.6, envelope(C.cream), -14) + g(43, 18, 0.6, envelope(C.sky, C.gold), 12) + p('M6 25H58L55 54Q54 59 49 59H15Q10 59 9 54Z', C.wood) + p('M6 25H58L55 40Q32 52 9 40Z', C.dark) + box(27, 40, 10, 11, 2, C.gold) + g(32, 33, 0.42, envelope(C.cream, '')),
  ],
  basket: [1, 2, 3].map(n => () => ground(28, 60) + line('M12 31Q14 3 32 3T52 31', INK, 7.5) + line('M12 31Q14 3 32 3T52 31', [C.wood, C.wood, C.gold][n - 1], 3.6) + g(20, 25, 0.85, spool(C.rust), -8) + g(44, 24, 0.85, spool(C.teal), 9) + (n > 1 ? g(32, 19, 0.85, spool(C.gold)) : line('M31 28L33 13', INK, 1.8) + ring(33, 12, 3.4, C.gold)) + p('M4 30H60L54 55Q53 59 49 59H15Q11 59 10 55Z', [C.wood, '#c9853f', C.rust][n - 1]) + line('M8 38H56M10 46H54M12 53H52', n === 3 ? '#a8412b' : C.dark, 1.5) + line('M20 32L22 58M32 32V58M44 32L42 58', n === 3 ? '#a8412b' : C.dark, 1.5) + box(3, 27, 58, 7, 3, n === 3 ? C.gold : '#d79a5f') + (n > 1 ? g(32, 45, 0.95, button(n === 3 ? C.gold : C.cream)) : '')),
  cart: [1, 2, 3].map(n => () => ground(26, 61) + wheels + line('M57 46V8Q57 4 53 4', INK, 4) + p('M8 24L10 50H54L56 24Z', [C.sage, C.teal, C.rust][n - 1]) + `<path d="M8 24L9.700 46H54.300L56 24Z" fill="#432f3f" opacity=".22"/>` + [[C.rust, 14, 30], [C.gold, 23, 26], [C.navy, 32, 31], [C.rose, 41, 25], [C.teal, 50, 29]].slice(0, n === 1 ? 4 : 5).map(([c, x, h], i) => g(x as number, 40 - (h as number) / 2, 1, book(i === 0 && n === 3 ? C.sage : c as string, 8.600, h as number), n === 1 && i === 3 ? 10 : 0)).join('') + p('M7 36H57L55 51H9Z', [C.sage, C.teal, C.rust][n - 1]) + line('M12 41H52', n === 3 ? C.gold : C.cream, 2) + (n > 1 ? g(32, 44, 0.75, `<path d="M0 -4C5 -11 13 -2 0 8C-13 -2 -5 -11 0 -4Z" fill="${C.cream}" ${L}/>`) : '')),
  flossbox: [1, 2, 3].map(n => () => ground(28, 60) + p('M9 27L14 5H50L55 27Z', [C.plum, C.navy, C.rust][n - 1]) + p('M18 10H46L49 23H15Z', C.cream, `stroke="${INK}" stroke-width="1.300"`) + stitched(HEART, { r: C.rust }, 32, 17, 1.9) + box(5, 26, 54, 33, 4, [C.plum, C.navy, C.rust][n - 1]) + box(10, 31, 44, 23, 2, C.paper, `stroke="${INK}" stroke-width="1.300"`) + [C.rust, C.gold, C.sage, C.teal, C.rose].slice(0, n + 2).map((c, i, a) => g(32 + (i - (a.length - 1) / 2) * (n === 1 ? 13 : 9.500), 42.500, 0.5, skein(c, INK))).join('') + (n === 3 ? extra(2) : '')),
  parcel: [() => ground(24, 60) + box(8, 22, 48, 37, 3, '#d8a86c') + box(5, 15, 54, 12, 3, '#e4b97f') + box(27, 15, 10, 44, 0, C.rust) + p('M32 15Q18 -3 13 8Q14 17 32 15Q46 -3 51 8Q50 17 32 15Z', C.rust) + ring(32, 14, 3.6, C.gold) + g(17, 43, 0.6, button(C.teal))],
};
const made = new Map<string, string>();
/** The picture of an item. */
export function picture(k: Kind, n: number): string {
  const key = k + n;
  let svg = made.get(key);
  if (!svg) made.set(key, (svg = `<svg viewBox="0 0 64 64" aria-hidden="true">${DRAW[k][n - 1]()}</svg>`));
  return svg;
}
