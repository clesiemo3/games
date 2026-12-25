// The keep, cushions, furniture and little icons, as SVG text.
import { INK, line } from './art-heroes.ts';
import type { SpotKind } from './maps.ts';
/** A castle made of cardboard boxes, 120 x 120, standing on y 112. */
const FLAGS = [
  `<path d="M61 4Q76 -2 90 8Q78 12 90 22Q74 18 61 22Z" fill="#c8443f" ${line(2.600)}/><text x="70" y="17" font-size="11" font-weight="900" fill="#fff" font-family="ui-rounded, sans-serif">9</text>`,
  `<path d="M61 4Q76 -2 92 4V22Q76 16 61 22Z" fill="#4a9aa8" ${line(2.600)}/><path d="M72 12L66 7V17ZM71 12Q78 5 86 11Q79 18 71 12Z" fill="#ffe08a"/><circle cx="82" cy="10.500" r="1.300" fill="#2b2a33"/>`,
  `<path d="M61 4H92V22H61Z" fill="#e2607a"/><path d="M61 8.500H92V22H61Z" fill="#f3c04b"/><path d="M61 13H92V22H61Z" fill="#7fc06a"/><path d="M61 17.500H92V22H61Z" fill="#6f9fd8"/><path d="M61 4H92L87 13L92 22H61Z" fill="none" ${line(2.600)}/>`,
  `<path d="M61 4Q76 -2 92 4L86 13L92 22Q76 16 61 22Z" fill="#f09a3c" ${line(2.600)}/><path d="M67 3L69 11M74 1.500L76 10M81 2.500L82 10M70 20L71 14M78 19L79 13" stroke="#2b2a33" stroke-width="2.600" stroke-linecap="round"/>`,
];
export const keepArt = (flag = 0) => `<ellipse cx="60" cy="110" rx="54" ry="9" fill="#000" opacity=".2"/>
  <path d="M58 32V3" ${line(7.500)}/><path d="M58 32V3" stroke="#f6e3b4" stroke-width="3.400" stroke-linecap="round"/>${FLAGS[flag] ?? FLAGS[0]}
  <path d="M38 72V32H46V38H54V32H66V38H74V32H82V72Z" fill="#cf9f62" ${line()}/><path d="M8 110V48H15V54H22V48H29V54H36V48H41V110Z" fill="#d9ab6e" ${line()}/><path d="M79 110V48H84V54H91V48H98V54H105V48H112V110Z" fill="#d9ab6e" ${line()}/><path d="M36 112V62H43V68H51V62H69V68H77V62H84V112Z" fill="#e3b97e" ${line()}/>
  <path d="M47 112V92Q47 78 60 78Q73 78 73 92V112Z" fill="#5a3c26" ${line()}/><path d="M53 100Q57 96 60 100Q63 96 67 100L60 108Z" fill="#f08a9b"/><path d="M20 66Q20 60 24.500 60Q29 60 29 66V76H20Z" fill="#5a3c26" ${line(2.400)}/><path d="M91 66Q91 60 95.500 60Q100 60 100 66V76H91Z" fill="#5a3c26" ${line(2.400)}/>
  <path d="M12 92H34M86 92H108" stroke="#efd9a4" stroke-width="6"/><path d="M54 44H66V54H54Z" fill="#5a3c26" ${line(2.400)}/>`;
export const KEEP = keepArt();
const cushion = (a: string, b: string, y = 0) => `<g transform="translate(0 ${y})"><path d="M8 34Q4 26 12 22Q40 12 68 22Q76 26 72 34Q78 48 66 54Q40 62 14 54Q2 48 8 34Z" fill="${b}" ${line(2.600)}/><ellipse cx="40" cy="33" rx="30" ry="13" fill="${a}"/><path d="M16 35Q40 46 64 35" stroke="#fff" stroke-opacity=".45" stroke-width="2.200" stroke-dasharray="5 4" fill="none"/><circle cx="40" cy="33" r="3" fill="${b}"/><circle cx="8" cy="52" r="4" fill="#f3e3a0" ${line(2)}/><circle cx="72" cy="52" r="4" fill="#f3e3a0" ${line(2)}/></g>`;
/** Cushions, 80 x 80, with the middle of the seat near 40, 40. */
export function spotArt(kind: SpotKind, region: number, style = 0): string {
  const [a, b] = [['#8fb8d8', '#5f8fb6'], ['#e9a9a0', '#c97a72'], ['#a99ad8', '#7766b0']][region];
  const shade = '<ellipse cx="40" cy="57" rx="36" ry="10" fill="#000" opacity=".18"/>';
  switch (kind) {
    case 'perch': return `<ellipse cx="40" cy="72" rx="30" ry="7" fill="#000" opacity=".2"/><path d="M14 70Q40 80 66 70L64 62Q40 70 16 62Z" fill="#8a5a3a" ${line(2.600)}/><path d="M30 42H50V68Q40 71 30 68Z" fill="#dcbf8a" ${line(2.600)}/><path d="M31 49L49 52M31 55L49 58M31 61L49 64" stroke="#a9834f" stroke-width="2"/>${cushion('#a5cf9a', '#6fa565', -6)}`;
    case 'sun': return `<ellipse cx="40" cy="42" rx="39" ry="27" fill="#ffe38a" opacity=".55"/>${shade}${cushion('#ffd86b', '#e8a93a')}`;
    case 'catnip': return `${shade}<path d="M6 40Q-2 26 4 14Q14 22 14 38ZM74 40Q82 26 76 14Q66 22 66 38ZM18 26Q14 10 24 2Q30 14 26 26ZM62 26Q66 10 56 2Q50 14 54 26Z" fill="#7fc06a" ${line(2.400)}/>${cushion('#c9b3ee', '#9676cf')}<circle cx="22" cy="9" r="3" fill="#c08be0"/><circle cx="58" cy="9" r="3" fill="#c08be0"/>`;
    case 'dim': return `<ellipse cx="40" cy="42" rx="39" ry="26" fill="#0d0a1c" opacity=".45"/>${cushion('#5c5878', '#403c58')}`;
    default: {
      if (style === 1) return `${shade}${cushion('#f2838f', '#d2516d')}<path d="M22 28v3M32 24v3M48 24v3M58 28v3M28 38v3M52 38v3" stroke="#ffe9a8" stroke-width="2.600" stroke-linecap="round"/><path d="M40 21L33 16L38 17L40 11L42 17L47 16Z" fill="#7fc06a" ${line(1.600)}/>`;
      if (style === 2) return `${shade}${cushion('#4b5aa8', '#2f3a78')}${[[24, 30], [40, 25], [56, 31], [33, 39], [49, 40]].map(([x, y], i) => `<path d="M${x} ${y - 4}L${x + 1.3} ${y - 1.3}L${x + 4} ${y}L${x + 1.3} ${y + 1.3}L${x} ${y + 4}L${x - 1.3} ${y + 1.3}L${x - 4} ${y}L${x - 1.3} ${y - 1.3}Z" fill="${i % 2 ? '#fff6d8' : '#ffe08a'}"/>`).join('')}`;
      if (style === 3) return `${shade}${cushion('#fff0b8', '#d9a02c')}<path d="M30 37L28 26L35 31L40 23L45 31L52 26L50 37Z" fill="#f3c04b" ${line(1.800)}/>`;
      return shade + cushion(a, b);
    }
  }
}
type Thing = { w: number; h: number; art: string };
/** Furniture and plants for each region. */
export const THINGS: Thing[][] = [
  [ { w: 60, h: 80, art: `<ellipse cx="30" cy="74" rx="22" ry="5" fill="#000" opacity=".18"/><path d="M30 46Q4 40 8 14Q26 18 30 44Q28 10 40 2Q50 18 33 45Q40 22 56 20Q56 42 32 48Z" fill="#5f9d62" ${line(2.600)}/><path d="M14 46H46L42 74H18Z" fill="#c8704a" ${line(2.600)}/><path d="M12 44H48V52H12Z" fill="#dd875d" ${line(2.600)}/>` },
    { w: 100, h: 74, art: `<ellipse cx="50" cy="68" rx="46" ry="5" fill="#000" opacity=".18"/><path d="M16 40V16Q18 6 30 6H70Q82 6 84 16V40Z" fill="#c2607a" ${line(2.600)}/><path d="M50 8V40" ${line(2)}/><path d="M12 38H88V60H12Z" fill="#d87c93" ${line(2.600)}/><path d="M4 36Q4 26 13 26Q21 27 21 37V62H6ZM96 36Q96 26 87 26Q79 27 79 37V62H94Z" fill="#c2607a" ${line(2.600)}/><path d="M12 62V69M88 62V69" ${line(5)}/>` },
    { w: 60, h: 50, art: `<ellipse cx="30" cy="45" rx="27" ry="4" fill="#000" opacity=".18"/><path d="M4 34H54V44H4Z" fill="#4a8fa6" ${line(2.400)}/><path d="M9 23H57V34H9Z" fill="#e0a83e" ${line(2.400)}/><path d="M5 12H48V23H5Z" fill="#a8455f" ${line(2.400)}/><path d="M14 12V23M20 34V44M17 23V34" stroke="#fff6df" stroke-width="3"/>` },
    { w: 56, h: 32, art: `<ellipse cx="28" cy="27" rx="25" ry="4" fill="#000" opacity=".18"/><path d="M4 10H52L48 27H8Z" fill="#5b9fc0" ${line(2.400)}/><ellipse cx="28" cy="10" rx="24" ry="7" fill="#7b5236" ${line(2.400)}/><path d="M18 8Q22 4 26 8M29 10Q34 5 39 9" stroke="#c98d5a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M21 19L28 16L35 19L28 23Z" fill="#fff6df"/>` },
    { w: 40, h: 40, art: `<ellipse cx="20" cy="36" rx="16" ry="3" fill="#000" opacity=".18"/><circle cx="20" cy="21" r="15" fill="#ee7fa5" ${line(2.400)}/><path d="M7 16Q20 10 34 19M6 24Q19 17 33 28M15 7Q11 21 20 35" stroke="#fbc4d6" stroke-width="2" fill="none"/><path d="M32 30Q40 38 30 38" stroke="#ee7fa5" stroke-width="3" fill="none"/>` } ],
  [ { w: 60, h: 50, art: `<ellipse cx="30" cy="45" rx="27" ry="5" fill="#000" opacity=".18"/><path d="M6 44Q-2 30 10 24Q10 8 26 10Q38 0 46 14Q60 18 54 32Q58 44 48 45Z" fill="#5d9a4c" ${line(2.600)}/><circle cx="20" cy="24" r="3.500" fill="#f08a9b"/><circle cx="36" cy="18" r="3.500" fill="#f08a9b"/><circle cx="42" cy="33" r="3.500" fill="#f08a9b"/><circle cx="26" cy="36" r="3.500" fill="#f08a9b"/>` },
    { w: 44, h: 46, art: `<ellipse cx="22" cy="41" rx="17" ry="4" fill="#000" opacity=".18"/><path d="M16 22H28L31 41H13Z" fill="#f6ead0" ${line(2.400)}/><path d="M2 24Q4 4 22 4Q40 4 42 24Q22 30 2 24Z" fill="#d8573f" ${line(2.400)}/><circle cx="14" cy="15" r="3.500" fill="#fff"/><circle cx="27" cy="11" r="3" fill="#fff"/><circle cx="33" cy="20" r="3" fill="#fff"/>` },
    { w: 34, h: 56, art: `<path d="M17 54V26" stroke="#4c8040" stroke-width="4"/><path d="M17 44Q4 42 4 32Q16 32 17 44ZM17 48Q30 46 31 36Q18 36 17 48Z" fill="#6aa956" ${line(2)}/><g ${line(2)} fill="#ffd45e"><circle cx="17" cy="7" r="5.500"/><circle cx="26" cy="14" r="5.500"/><circle cx="23" cy="24" r="5.500"/><circle cx="11" cy="24" r="5.500"/><circle cx="8" cy="14" r="5.500"/></g><circle cx="17" cy="16" r="6" fill="#a8622f" ${line(2)}/>` },
    { w: 70, h: 52, art: `<ellipse cx="34" cy="48" rx="24" ry="4" fill="#000" opacity=".18"/><path d="M50 26L66 10M62 6L70 13" ${line(6)}/><path d="M16 20Q2 18 6 34Q8 42 17 42" ${line(4)} fill="none"/><path d="M16 18H50L53 48H14Z" fill="#6f9fc4" ${line(2.600)}/><path d="M18 26H50" stroke="#a9cbe4" stroke-width="3"/>` },
    { w: 90, h: 46, art: `<path d="M4 18H86M4 32H86" ${line(8)}/><path d="M4 18H86M4 32H86" stroke="#f1e3c4" stroke-width="4"/>${[10, 27, 44, 61, 78].map(x => `<path d="M${x - 6} 44V10L${x} 3L${x + 6} 10V44Z" fill="#fbf1d8" ${line(2.400)}/>`).join('')}` } ],
  [ { w: 56, h: 74, art: `<path d="M8 72V24H48V72Z" fill="#a35a4e" ${line(2.600)}/><path d="M8 36H48M8 48H48M8 60H48M22 24V36M36 36V48M20 48V60M34 60V72" stroke="#7c3f3a" stroke-width="2.400"/><path d="M4 16H52V26H4Z" fill="#c07463" ${line(2.600)}/><path d="M24 12Q16 4 26 0M34 12Q42 4 34 -2" stroke="#d6cdea" stroke-opacity=".6" stroke-width="4" fill="none" stroke-linecap="round"/>` },
    { w: 60, h: 64, art: `<path d="M30 62V6M12 14H48M18 24H42M12 9V19M48 9V19M22 20V28M38 20V28" ${line(4.500)}/><path d="M30 60V6M12 14H48M18 24H42" stroke="#b7bcc8" stroke-width="1.800"/><path d="M18 62L30 46L42 62" ${line(3.500)} fill="none"/>` },
    { w: 60, h: 48, art: `<path d="M4 44L14 6H56L46 44Z" fill="#ffd98a" ${line(2.800)}/><path d="M35 6L25 44M9 25H51" ${line(2.800)}/><path d="M18 12L13 20M42 12L37 20" stroke="#fff6d8" stroke-width="3" stroke-linecap="round"/>` },
    { w: 50, h: 56, art: `<ellipse cx="25" cy="51" rx="20" ry="4" fill="#000" opacity=".25"/><path d="M10 28H40L36 51H14Z" fill="#6d7f9e" ${line(2.600)}/><path d="M25 28Q8 24 10 8Q22 12 25 27Q28 6 42 6Q42 24 25 28Z" fill="#6aa977" ${line(2.400)}/><circle cx="42" cy="8" r="3.500" fill="#c9a3f0"/><circle cx="11" cy="9" r="3.500" fill="#c9a3f0"/>` },
    { w: 44, h: 60, art: `<ellipse cx="22" cy="40" rx="24" ry="22" fill="#ffd98a" opacity=".25"/><path d="M22 58V50" ${line(4)}/><path d="M10 24H34L31 50H13Z" fill="#ffe09a" ${line(2.600)}/><path d="M6 24L22 10L38 24Z" fill="#4b4668" ${line(2.600)}/><path d="M22 34Q17 42 22 46Q27 42 22 34Z" fill="#f2874b"/>` } ],
];
const icon = (art: string, box = '0 0 40 40') => `<svg viewBox="${box}" aria-hidden="true">${art}</svg>`;
/** A paw print for the levels. */
export const pawArt = (color: string) => `<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="${color}" ${line(2.400)}><ellipse cx="7.500" cy="18" rx="4.500" ry="5.500"/><ellipse cx="15.500" cy="9" rx="4.500" ry="6"/><ellipse cx="25.500" cy="9" rx="4.500" ry="6"/><ellipse cx="33" cy="18" rx="4.500" ry="5.500"/><path d="M20 19Q30 20 31 29Q30 36 20 34Q10 36 9 29Q10 20 20 19Z"/></g></svg>`;
/** Cardboard hat worn by Alley Cat enemies. */
export const HAT_ART = `<path d="M6 26L14 6H34L42 26Z" fill="#d9ab6e" ${line(3)}/><path d="M1 26H47V33H1Z" fill="#c4935a" ${line(3)}/><path d="M21 6L20 26H28L27 6Z" fill="#efd9a4"/>`;
export const ICON = {
  biscuit: icon(`<path d="M12 20L3 11V29ZM10 20Q20 6 31 10Q38 14 38 20Q38 26 31 30Q20 34 10 20Z" fill="#eba65c" ${line(2.400)}/><path d="M25 12Q21 20 25 28" stroke="#b56f32" stroke-width="2" fill="none"/><circle cx="31" cy="17" r="2" fill="${INK}"/>`),
  heart: icon(`<path d="M20 35Q4 24 4 14Q5 5 13 5Q18 6 20 11Q22 6 27 5Q35 5 36 14Q36 24 20 35Z" fill="#e2607a" ${line(2.400)}/><path d="M10 14Q11 10 14 10" stroke="#fbc4d6" stroke-width="3" fill="none" stroke-linecap="round"/>`),
  star: icon(`<path d="M20 3L25 14L37 15.500L28 24L30.500 36L20 30L9.500 36L12 24L3 15.500L15 14Z" fill="#f3c04b" ${line(2.400)}/>`),
  nostar: icon('<path d="M20 3L25 14L37 15.500L28 24L30.500 36L20 30L9.500 36L12 24L3 15.500L15 14Z" fill="#000" fill-opacity=".13" stroke="#000" stroke-opacity=".25" stroke-width="2.400" stroke-linejoin="round"/>'),
  pause: icon(`<path d="M13 9V31M27 9V31" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>`),
  play: icon(`<path d="M12 8L32 20L12 32Z" fill="currentColor" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>`),
  menu: icon(`<path d="M8 11H32M8 20H32M8 29H32" stroke="currentColor" stroke-width="4.500" stroke-linecap="round"/>`),
  back: icon(`<path d="M24 8L12 20L24 32" stroke="currentColor" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`),
  close: icon(`<path d="M11 11L29 29M29 11L11 29" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>`),
  cloud: icon(`<path d="M12 31H29A7 7 0 0 0 30 17A10 10 0 0 0 10.500 16.300A7.400 7.400 0 0 0 12 31Z" fill="currentColor"/>`),
  sound: icon(`<path d="M6 15H13L22 7V33L13 25H6Z" fill="currentColor" stroke="currentColor" stroke-width="2.500" stroke-linejoin="round"/><path d="M27 14Q31 20 27 26M31 9Q39 20 31 31" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/>`),
  mute: icon(`<path d="M6 15H13L22 7V33L13 25H6Z" fill="currentColor" stroke="currentColor" stroke-width="2.500" stroke-linejoin="round"/><path d="M27 15L36 25M36 15L27 25" stroke="currentColor" stroke-width="3.500" stroke-linecap="round"/>`),
  lock: icon(`<path d="M12 18V13Q12 5 20 5Q28 5 28 13V18" stroke="currentColor" stroke-width="4" fill="none"/><rect x="8" y="17" width="24" height="18" rx="4" fill="currentColor"/>`),
  storm: icon(`<circle cx="20" cy="22" r="14" fill="#ee7fa5" ${line(2.400)}/><path d="M8 18Q20 11 33 20M7 25Q19 18 32 29M15 9Q11 22 20 36" stroke="#fbc4d6" stroke-width="2.200" fill="none"/><path d="M6 4L10 9M20 1V6M34 4L30 9" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`),
  yawn: icon(`<circle cx="18" cy="22" r="14" fill="#8fb8e8" ${line(2.400)}/><path d="M9 18Q12 21 15 18M21 18Q24 21 27 18" ${line(2.400)} fill="none"/><ellipse cx="18" cy="28" rx="4.500" ry="5.500" fill="#4a2f45"/><path d="M29 4H37L30 12H38" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`),
};
