// The visitors, drawn as busts in a 100 by 100 box, and Lene the library cat.
import type { Who } from './story.ts';
import { C, INK, box, g, line, oval, p, ring } from './art.ts';
type Look = { skin: string; shade: string; hair: string; behind?: string; top: string; brow?: string; coat: string; collar: string; extra?: string; mouth?: string; eyes?: string };
const thin = `stroke="${INK}" stroke-width="1.600" stroke-linejoin="round"`;
const LOOKS: Record<Who, Look> = {
  odile: { skin: '#8d5a3c', shade: '#74452c', hair: '#d9d4d2', behind: ring(50, 20, 13, '#d9d4d2'), top: p('M25 46Q22 22 50 21Q78 22 75 46Q70 32 50 32Q30 32 25 46Z', '#d9d4d2'), coat: C.plum, collar: p('M36 80L50 92L64 80L58 75H42Z', C.cream),
    extra: `<circle cx="39" cy="49" r="8" fill="#fff" fill-opacity=".25" stroke="${C.gold}" stroke-width="2.400"/><circle cx="61" cy="49" r="8" fill="#fff" fill-opacity=".25" stroke="${C.gold}" stroke-width="2.400"/>` + line('M47 48Q50 46 53 48', C.gold, 2.4) },
  bram: { skin: '#f0c29c', shade: '#dca27a', hair: '#b5562f', top: p('M24 36Q26 14 50 14Q74 14 76 36Z', C.navy) + p('M22 36Q50 28 78 36Q80 43 70 42Q50 36 30 42Q20 43 22 36Z', '#35466f') + ring(50, 25, 4, C.gold), coat: C.navy, collar: p('M38 78L50 90L62 78Z', C.cream) + line('M50 90V100', C.gold, 2.4),
    extra: p('M30 57Q36 61 43 59Q50 55 57 59Q64 61 70 57Q70 76 50 77Q30 76 30 57Z', '#b5562f') + p('M43 64Q50 70 57 64Q50 62 43 64Z', '#fff', thin), mouth: '' },
  noor: { skin: '#c98f62', shade: '#ab7146', hair: C.teal, behind: p('M20 48Q18 14 50 13Q82 14 80 48Q82 74 74 88H26Q18 74 20 48Z', C.teal), top: p('M26 50Q24 24 50 23Q76 24 74 50Q80 74 60 82Q72 66 71 48Q66 31 50 31Q34 31 29 48Q28 66 40 82Q20 74 26 50Z', C.teal), coat: C.gold, collar: p('M30 82Q50 96 70 82Q62 78 50 80Q38 78 30 82Z', '#246a66') },
  fenn: { skin: '#f3cdb0', shade: '#dcaa88', hair: '#f4f0ea', behind: ring(26, 45, 8, '#f4f0ea') + ring(74, 45, 8, '#f4f0ea'), top: '', brow: line('M33 41Q39 37 44 41M56 41Q61 37 67 41', '#fff', 3.4), coat: C.wood, collar: p('M40 77L50 84L60 77L63 88L50 84L37 88Z', C.rust),
    extra: p('M36 61Q43 55 50 60Q57 55 64 61Q58 67 50 64Q42 67 36 61Z', '#f4f0ea') + `<circle cx="61" cy="49" r="8" fill="#fff" fill-opacity=".3" stroke="${C.gold}" stroke-width="2.200"/>` + line('M68 53Q74 64 70 80', C.gold, 1.5), mouth: '' },
  juno: { skin: '#6f4530', shade: '#573321', hair: '#2f2227', behind: ring(22, 27, 14, '#2f2227') + ring(78, 27, 14, '#2f2227'), top: p('M25 47Q21 21 50 21Q79 21 75 47Q70 35 58 34Q50 38 42 34Q30 35 25 47Z', '#2f2227') + g(29, 31, 0.8, ring(0, 0, 5, C.gold)) + g(71, 31, 0.8, ring(0, 0, 5, C.gold)), coat: C.rust, collar: p('M36 79Q50 90 64 79Q50 76 36 79Z', C.cream) + g(50, 95, 1, p('M-7 0Q-7 -6 0 -6Q7 -6 7 0Q0 5 -7 0Z', C.gold, thin) + line('M-7 -3L-11 -7M7 -3L11 -7', INK, 1.6)),
    mouth: p('M42 63Q50 73 58 63Q50 65 42 63Z', '#fff', thin) },
  marta: { skin: '#f5cba6', shade: '#dfa97e', hair: '#e2a63f', behind: p('M23 44Q16 66 26 76Q36 72 34 50ZM77 44Q84 66 74 76Q64 72 66 50Z', '#e2a63f'), top: p('M25 46Q26 32 50 32Q74 32 75 46Q80 20 50 17Q20 20 25 46Z', '#e2a63f') + p('M26 32Q28 11 50 11Q72 11 74 32Q50 21 26 32Z', C.rose) + `<g fill="#fff"><circle cx="38" cy="20" r="2"/><circle cx="50" cy="16" r="2"/><circle cx="62" cy="20" r="2"/></g>`, coat: C.sage, collar: p('M34 82L40 100H60L66 82Q50 88 34 82Z', C.cream), extra: `<circle cx="32" cy="58" r="4.500" fill="#e8836f" opacity=".5"/><circle cx="68" cy="58" r="4.500" fill="#e8836f" opacity=".5"/>` },
  priya: { skin: '#b57a4e', shade: '#96603a', hair: '#33262e', behind: p('M23 42Q14 70 22 90H36L34 46ZM77 42Q86 70 78 90H64L66 46Z', '#33262e'), top: p('M25 50Q20 18 52 18Q80 19 75 50Q73 38 60 30Q44 40 30 38Q26 42 25 50Z', '#33262e'), coat: C.sky, collar: p('M38 78L50 93L62 78Z', '#b57a4e') + box(63, 86, 10, 11, 2, C.cream, thin) + line('M68 88.500V94.500M65 91.500H71', C.rust, 2) },
  tomas: { skin: '#dba278', shade: '#c08256', hair: '#4a3a38', top: p('M25 38Q24 12 50 12Q76 12 75 38Z', C.rust) + box(22, 32, 56, 10, 5, '#e4775c') + ring(50, 11, 5, C.cream), coat: '#e9dcc0', collar: box(35, 76, 30, 10, 5, '#d8c69f') + line('M34 100V92M42 100V90M50 100V90M58 100V90M66 100V92', '#c4ae82', 2), extra: `<path d="M31 58Q34 76 50 76Q66 76 69 58Q60 61 50 60Q40 61 31 58Z" fill="#4a3a38" opacity=".38"/>` },
};
export function portrait(who: Who) {
  const k = LOOKS[who];
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${k.behind ?? ''}
    ${p('M10 104Q10 80 36 77H64Q90 80 90 104Z', k.coat)}${p('M41 66V79Q50 87 59 79V66Z', k.shade)}${k.collar}
    ${oval(26, 51, 4.500, 6, k.skin)}${oval(74, 51, 4.500, 6, k.skin)}${p('M26 44Q26 22 50 22Q74 22 74 44V52Q73 75 50 75Q27 75 26 52Z', k.skin)}
    ${k.brow ?? line('M34 40Q39 37 43 40M57 40Q61 37 66 40', who === 'odile' ? '#d9d4d2' : INK, 2)}
    <g class="eyes"><ellipse cx="39" cy="49" rx="3" ry="4" fill="${INK}"/><ellipse cx="61" cy="49" rx="3" ry="4" fill="${INK}"/><circle cx="40" cy="47.500" r="1.100" fill="#fff"/><circle cx="62" cy="47.500" r="1.100" fill="#fff"/></g>
    ${line('M50 51Q53 57 49 58', k.shade, 2.2)}${k.mouth ?? line('M43 64Q50 70 57 64', INK, 2.2)}${k.top}${k.extra ?? ''}</svg>`;
}
/** Lene, a calico with a black mask and a white blaze, asleep. About 60 wide and 34 tall, sitting on y = 0. */
export const cat = () => `<g class="cat">${p('M-26 0Q-32 -20 -8 -26Q22 -30 28 -8Q29 0 22 0Z', '#fdf8ef')}
  <path d="M-2 -26Q16 -28 22 -18Q14 -10 4 -14Q-2 -18 -2 -26Z" fill="#cf7f3d"/><path d="M22 -18Q28 -12 27.500 -4Q18 -2 14 -10Q16 -15 22 -18Z" fill="#2f2b30"/>${line('M24 -2Q10 3 -4 -2', INK, 6)}${line('M24 -2Q10 3 -4 -2', '#cf7f3d', 3)}
  ${p('M-30 -6L-31 -24L-23 -18H-15L-7 -24L-8 -6Q-10 2 -19 2Q-28 2 -30 -6Z', '#fdf8ef')}<path d="M-29.500 -21L-23 -17L-20 -17L-21 -8L-29 -6Z" fill="#2f2b30"/><path d="M-8.500 -21L-15 -17L-17 -17L-16 -8L-9 -6Z" fill="#cf7f3d"/>
  <path d="M-27 -8Q-25 -6 -22.500 -8M-15.500 -8Q-13 -6 -11 -8" fill="none" stroke="#fff3dc" stroke-width="1.600" stroke-linecap="round"/><path d="M-20.500 -4H-17.500L-19 -2Z" fill="#dd7280"/></g>`;
