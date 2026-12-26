// Drawings as SVG text. The pets' faces come from the other games, so they always look like themselves; the poses are drawn here.
import { dog } from '../../catnap-quilt/src/art.ts';
import { INK, heroPart, line } from '../../paws-and-parapets/src/art-heroes.ts';
import type { HeroId } from '../../paws-and-parapets/src/data.ts';
import { DOGS } from './sim.ts';
import { catOf } from './cats.ts';
import type { CatId } from './sim.ts';
export { INK, line };
export type Mood = 'head' | 'blep' | 'shut';
/** The head alone: Paws & Parapets draws the hat after it. Box x 20 to 80, y 8 to 68. */
export const head = (id: CatId, mood: Mood = 'head') => { const s = heroPart(catOf(id).hero as HeroId, mood); return s.slice(0, s.indexOf('</g>') + 4); };
export const hasTongue = (id: CatId) => id === 'midna' || id === 'chego';
/** Looks up at the thrower, looks down at the board: the cat lies on its perch, whose top is at y 80. Box -20 -6 140 100. */
export function catLying(id: CatId, mood: Mood = 'head', scarf = '#c8443f'): string {
  const { fur } = catOf(id), fluffy = id === 'cassian', tip = { midna: '#4d3b2d', lene: '#2f2b30', toby: '#b8652a', cassian: '#383034', chego: '#5a4229', triscuit: '#48443f' }[id], w = fluffy ? 15 : 10;
  const tail = 'M94 72Q114 74 112 88Q110 100 100 98';
  return `<path d="${tail}" ${line(w + 5)} fill="none"/><path d="${tail}" stroke="${fur}" stroke-width="${w}" fill="none" stroke-linecap="round"/>${tip === fur ? '' : `<path d="M111 92Q108 99 100 98" stroke="${tip}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`}
    <path d="${fluffy ? 'M8 82Q2 70 10 62L10 54L20 53L26 44L38 44L62 42L72 45L80 43L88 50L98 52L100 62Q108 72 98 82Z' : 'M8 82Q2 56 28 46Q60 36 86 48Q106 60 98 82Z'}" fill="${fur}" ${line()}/>
    ${id === 'lene' ? '<path d="M78 45Q100 54 101 72L84 70Q74 58 78 45Z" fill="#2f2b30"/><path d="M84 70L101 72L98 80L82 80Z" fill="#cf7f3d"/>' : fluffy ? '' : `<path d="M82 50Q78 58 80 66M91 55Q86 62 88 71M14 58Q19 63 18 70" stroke="${tip}" stroke-width="4" fill="none" stroke-linecap="round"/>`}
    <path d="M28 64Q50 78 72 64L73 73Q50 87 27 73Z" fill="${scarf}" ${line(2.4)}/><path d="M62 72L72 94L60 96L55 76Z" fill="${scarf}" ${line(2.4)}/><path d="M58 88L70 86" stroke="#fff3dc" stroke-width="3"/>
    ${head(id, mood)}`;
}
/** One front leg hanging over the edge, turned around its shoulder at 0, 0. Open at the top, so it grows out of the body. Box -14 -10 28 48. */
export const paw = (id: CatId) => { const { fur, sock } = catOf(id), side = 'M-7.500 -3Q-7 4 -7 10V23Q-8 32 0 32Q8 32 7 23V10Q7 4 7.500 -3'; return `<path d="${side}Q0 -11 -7.500 -3Z" fill="${fur}"/><path d="M-6 18V23Q-7 31 0 31Q7 31 6 23V18Z" fill="${sock}"/><path d="${side}" ${line(2.4)} fill="none"/><path d="M-2.500 27V31M2.500 27V31" ${line(1.6)}/>`; };
export const catFace = (id: CatId, mood: Mood = 'head') => `<svg viewBox="16 4 68 68" aria-hidden="true">${head(id, mood)}</svg>`;

/** A dog's face from Catnap Quilt, without its frown: tonight nobody is cross. Box 10 4 80 82. */
export function dogHead(who: number, shut = false): string {
  const s = dog(who, shut), from = s.indexOf('<path', s.indexOf('cy="83"')); // after the body and the collar
  const face = s.slice(from, s.lastIndexOf('</g>')).replace(/<path d="M31 29L44 34M69 29L56 34"[^>]*>/, '');
  return face + (who ? '' : '<path d="M46 60Q50 65 54 60V66Q54 70 50 70Q46 70 46 66Z" fill="#f08a9b" stroke="#16141a" stroke-width="1.500"/>');
}
export const dogFace = (who: number, shut = false) => `<svg viewBox="8 2 84 98" aria-hidden="true"><path d="M27 96Q26 72 40 68H60Q74 72 73 96Z" fill="#35323b" ${line()}/><path d="M31 74Q50 84 69 74L68 82Q50 92 32 82Z" fill="${COLLAR[who]}" ${line()}/><circle cx="50" cy="87" r="4.500" fill="#f6e3a1" ${line(2)}/>${dogHead(who, shut)}</svg>`;
export const COLLAR = ['#c8443f', '#e0a92e', '#3f86c8'];
/** The dog with its basket, trotting to the right. 0, 0 is the middle of the basket's rim and the feet are at y 50, just as in sim.ts. */
export function dogTrot(who: number, stepping: 0 | 1 | 2, shut = false): string {
  const w = DOGS[who].width / 2, a = -w + 8, b = w + 12, fur = '#35323b', far = '#29262f', legs = who ? 11 : 7, d = [0, 5, -5][stepping], top = who ? 20 : 25;
  const lid = `M${a} 32Q${a} ${top} ${a + 12} ${top}H${b - 16}Q${b - 7} ${top - 2} ${b - 5} 4H${b + 16}Q${b + 20} 24 ${b + 13} 34Q${b + 7} 43 ${b - 6} 42H${a + 9}Q${a} 42 ${a} 32Z`;
  const leg = (x: number, lean: number) => `M${x} 33L${x + lean} 46.500`, legsNear = leg(a + 8, d) + leg(b - 4, -d), legsFar = leg(a + 17, -d) + leg(b + 5, d);
  const tail = who ? `M${a + 5} 27Q${a - 9} 20 ${a - 8 + d} 6` : `M${a + 5} 29L${a - 11 + d / 2} 13`, skirt = who ? '' : `M${a + 2} 36L${a + 8} 45L${a + 14} 40L${a + 20} 46L${a + 27} 40L${a + 34} 46L${a + 41} 40L${a + 48} 46L${b - 6} 40V34Z`;
  const run = (path: string, c: string, wide: number) => `<path d="${path}" stroke="${c}" stroke-width="${wide}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`, tailWide = who ? 5.5 : 7;
  // Every outline first and every fill after it, so tail, body, neck and legs are one dog with one line around it.
  return `${run(legsFar, INK, legs + 5)}${run(legsFar, far, legs)}
    ${run(tail, INK, tailWide + 5)}${run(legsNear, INK, legs + 5)}<path d="${lid}" fill="${INK}" ${line(5)}/>${skirt && `<path d="${skirt}" fill="${INK}" ${line(5)}/>`}
    ${run(tail, fur, tailWide)}<path d="${lid}" fill="${fur}"/>${skirt && `<path d="${skirt}" fill="${fur}"/>`}${run(legsNear, fur, legs)}
    <path d="M${a + 15} 32Q${a + 17} 37 ${a + 14 + d / 2} 41M${b + 3} 33Q${b + 4} 38 ${b + 2 - d / 2} 42" ${line(1.8)} fill="none"/>${basket(w)}
    <g transform="translate(${b - 19} ${who ? -20 : -18}) scale(.5)"><path d="M27 71Q50 84 73 71L74 83Q50 96 28 83Z" fill="${COLLAR[who]}" ${line(4)}/>${dogHead(who, shut)}</g>`;
}
function basket(w: number) {
  const rows = [8, 15].map(y => `M${-w + 3 + y * 0.2} ${y}H${w - 3 - y * 0.2}`).join(''), posts = Array.from({ length: Math.floor((w * 2 - 16) / 11) + 1 }, (_, i) => `M${(-w + 8 + i * 11).toFixed(0)} 4V22`).join('');
  return `<path d="M${-w} 0L${-w + 6} 23Q0 27 ${w - 6} 23L${w} 0Z" fill="#d9a45c" ${line(2.6)}/><path d="${rows}${posts}" stroke="#a9763a" stroke-width="2"/><path d="M${-w} 0Q0 5 ${w} 0" ${line(6)} fill="none"/><path d="M${-w} 0Q0 5 ${w} 0" stroke="#f0c988" stroke-width="3" fill="none" stroke-linecap="round"/>`;
}
export const YARN: Record<CatId, string> = { midna: '#ff9fc0', toby: '#7fb4ff', lene: '#ffd257', chego: '#ff8a5c', cassian: '#b79cff', triscuit: '#86e0c8' };
/** A ball of yarn of radius 10 around 0, 0. */
export const yarn = (c: string) => `<circle r="9.600" fill="${c}" ${line(1.8)}/><path d="M-8 -3Q0 -9 8 -3M-9 2Q0 -5 9 2M-7 6Q1 0 7 6M-3 -9Q3 0 -2 9" stroke="#2b2a33" stroke-opacity=".38" stroke-width="1.300" fill="none"/><path d="M-6 -5Q-3 -8 1 -7.500" stroke="#fff" stroke-opacity=".8" stroke-width="1.800" fill="none" stroke-linecap="round"/>`;
/** Things on the board, around 0, 0 at the size they have there. */
export const THINGS = {
  pillow: `<path d="M-13 -13Q0 -19 13 -13Q19 0 13 13Q0 19 -13 13Q-19 0 -13 -13Z" fill="#e86f8b" ${line(2)}/><path d="M-13 -13Q0 0 13 13M13 -13Q0 0 -13 13" stroke="#fff" stroke-opacity=".45" stroke-width="2" fill="none"/><circle r="3.200" fill="#ffe6a8" ${line(1.4)}/><path d="M-13 -13L-17 -17M13 -13L17 -17M-13 13L-17 17M13 13L17 17" stroke="#ffd257" stroke-width="3" stroke-linecap="round"/>`,
  bell: `<path d="M-12 8Q-9 4 -9 -3Q-8 -12 0 -12Q8 -12 9 -3Q9 4 12 8Q0 12 -12 8Z" fill="#f3c04b" ${line(2)}/><path d="M-5 -5Q-4 -9 -1 -9" stroke="#fff6d8" stroke-width="2" fill="none" stroke-linecap="round"/><circle cy="11" r="3" fill="#b98514" ${line(1.4)}/>`,
  globe: `<path d="M-15 13L-18 24H18L15 13Z" fill="#a4583c" ${line(2)}/><circle r="20" fill="#bfe6f5" fill-opacity=".28" ${line(2.2)}/><path d="M-16 9Q0 3 16 9Q10 18 0 18Q-10 18 -16 9Z" fill="#fff" fill-opacity=".9"/><path d="M0 -8L-7 4H7Z M0 -2L-9 9H9Z" fill="#4f9a6a"/><path d="M-13 -8Q-10 -14 -4 -16" stroke="#fff" stroke-width="2.600" fill="none" stroke-linecap="round"/>`,
  moon: `<circle r="17" fill="#ffe6a0" ${line(2)}/><circle cx="-6" cy="-8" r="3" fill="#e9c774"/><circle cx="9" cy="8" r="2.500" fill="#e9c774"/><path d="M-8 0Q-5 3 -2 0M4 0Q7 3 10 0M-2 7Q1 10 4 7" ${line(1.8)} fill="none"/>`,
  chimney: `<path d="M-15 4H15V34H-15Z" fill="#9a4a3f" ${line(2)}/><path d="M-15 14H15M-15 24H15M-4 4V14M6 14V24M-6 24V34" stroke="#6d2f2a" stroke-width="1.800"/><path d="M-18 0Q0 -5 18 0V6H-18Z" fill="#f4f7ff" ${line(2)}/>`,
  door: `<circle r="17" fill="#8a5a3a" ${line(2)}/><circle r="12.500" fill="#1a1530"/><path d="M-5 1Q0 -4 5 1Q6 6 0 6Q-6 6 -5 1Z" fill="#ffe6a8"/><circle cx="-6" cy="-4" r="2" fill="#ffe6a8"/><circle cx="-2" cy="-7" r="2" fill="#ffe6a8"/><circle cx="2.500" cy="-7" r="2" fill="#ffe6a8"/><circle cx="6.500" cy="-4" r="2" fill="#ffe6a8"/>`,
};
export const icicle = (len: number) => `<path d="M-7 0H7Q5 ${len * 0.5} 0 ${len}Q-5 ${len * 0.5} -7 0Z" fill="#c9f0ff" fill-opacity=".9" ${line(1.8)}/><path d="M-3 4Q-2 ${len * 0.4} -0.500 ${len * 0.7}" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>`;
const icon = (d: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const STAR = 'M12 2.500L15 9L22 9.700L16.700 14.300L18.300 21.300L12 17.600L5.700 21.300L7.300 14.300L2 9.700L9 9Z';
export const ICON = {
  menu: icon('<path d="M4 6H20M4 12H20M4 18H20"/>'), close: icon('<path d="M6 6L18 18M18 6L6 18"/>'), back: icon('<path d="M15 5L8 12L15 19"/>'), less: icon('<path d="M14 5L7 12L14 19"/>'), more: icon('<path d="M10 5L17 12L10 19"/>'),
  sound: icon('<path d="M4 9.500V14.500H8L13 19V5L8 9.500ZM16.500 9Q18.500 12 16.500 15M19 6.500Q22.500 12 19 17.500"/>'), mute: icon('<path d="M4 9.500V14.500H8L13 19V5L8 9.500ZM17 9.500L22 14.500M22 9.500L17 14.500"/>'), note: icon('<path d="M9 18V5L20 3V16"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="17.500" cy="16" r="2.500"/>'),
  cloud: icon('<circle cx="12" cy="8" r="4"/><path d="M4 21Q4 14 12 14Q20 14 20 21"/>'), lock: icon('<path d="M6 11H18V20H6ZM8.500 11V8Q8.500 4 12 4Q15.500 4 15.500 8V11"/>'),
  swap: icon('<path d="M4 9H18L14 5M20 15H6L10 19"/>'),
  star: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR}" fill="#ffd257" ${line(1.8)}/></svg>`, nostar: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR}" fill="#0002" stroke="currentColor" stroke-opacity=".55" stroke-width="1.800" stroke-linejoin="round"/></svg>`,
  bulb: '<svg viewBox="-11 -11 22 22" aria-hidden="true"><circle r="8" fill="#ffe9a8" stroke="#f3c04b" stroke-width="3"/></svg>', yarn: `<svg viewBox="-11 -11 22 22" aria-hidden="true">${yarn('#ff9fc0')}</svg>`,
};
