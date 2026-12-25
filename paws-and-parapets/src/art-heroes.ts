// Heroes, as SVG text. Cats stand facing us in a box 120 wide and 140 tall that starts at -10, -26; feet are at 50, 104.
import { HEROES } from './data.ts';
import type { HeroId } from './data.ts';
export const INK = '#2b2a33';
export const line = (w = 3) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
type Coat = { name: string; fur: string; tip: string; ink?: string; eye?: string; mask?: string; over?: string; fluffy?: boolean };
const brow = (c: string) => `<path d="M32 40V46M37 39V47M42 40V46" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`;

/** Fur from Catnap Quilt. The first six are real cats; the other four are made up. */
const COATS: Coat[] = [
  { name: 'Midna', fur: '#ab8f6c', tip: '#4d3b2d', eye: '#d79a35', // brown tabby, tongue out
    mask: '<path d="M26 66Q31 60 37 61Q43 60 48 66Q43 71 37 71Q31 71 26 66Z" fill="#f7ead4"/><path d="M29 41L31 47M35 39L35.500 46M40 39L39.500 46M46 41L44 47M18 55L23 53M56 55L51 53M18 61L23 60M56 61L51 60" stroke="#4d3b2d" stroke-width="2.600" stroke-linecap="round"/>',
    over: '<path d="M34 67.500H41V70.500Q41 75 37.500 75Q34 75 34 70.500Z" fill="#f08a9b" stroke="#2b2a33" stroke-width="1.600"/>' },
  { name: 'Lene', fur: '#fdf8ef', tip: '#2f2b30', ink: '#fff3dc', eye: '#b9cf78', // calico, black mask and white blaze
    mask: '<path d="M17 31L29 38L36 36L34 50L33 60L20 63Q17 58 17 51Z" fill="#2f2b30"/><path d="M57 31L45 38L41 37L42 50L42 60L54 61Q57 56 57 51Z" fill="#2f2b30"/><path d="M57 31L45 38L42 37L43 43L57 45Z" fill="#cf7f3d"/><path d="M33 40L37 40L37 61L35 69Q24 68 20 61L33 60Z" fill="#cf7f3d"/>' },
  { name: 'Toby', fur: '#cf7a35', tip: '#b8652a', eye: '#4a3423', // orange and white, orange moustache
    mask: '<path d="M37 41L41 54L56 58Q54 70 37 70Q20 70 18 58L33 54Z" fill="#fdf8ef"/><path d="M30 41L31 46M44 41L43 46" stroke="#a9571f" stroke-width="2.600" stroke-linecap="round"/><ellipse cx="31" cy="66" rx="4.200" ry="3" fill="#d98f52"/><ellipse cx="43" cy="66" rx="4.200" ry="3" fill="#d98f52"/>' },
  { name: 'Cassian', fur: '#383034', tip: '#383034', ink: '#dfe08a', eye: '#d5d96a', fluffy: true, // long black fur, tan tuft
    mask: '<path d="M20 35L22 45L27 40ZM54 35L52 45L47 40Z" fill="#66504a"/>' },
  { name: 'Chego', fur: '#b8925f', tip: '#5a4229', eye: '#b8c46a', // warm tabby, wide white blaze, tongue out
    mask: '<path d="M37 38Q42 48 43 55L53 63Q48 71 37 71Q26 71 21 63L31 55Q32 48 37 38Z" fill="#fdf8ef"/><path d="M28 41L29 47M46 41L45 47M18 54L23 52M56 54L51 52" stroke="#5a4229" stroke-width="2.800" stroke-linecap="round"/>',
    over: '<path d="M34.500 67.500H40.500V69.500Q40.500 73 37.500 73Q34.500 73 34.500 69.500Z" fill="#f08a9b" stroke="#2b2a33" stroke-width="1.400"/>' },
  { name: 'Triscuit', fur: '#8f8878', tip: '#48443f', eye: '#a9d0a0', // cool tabby, bold cheek stripes, big white chest
    mask: '<path d="M39 37Q46 46 42 56L55 60Q52 71 37 71Q24 71 20 64L33 58Q34 46 39 37Z" fill="#fdf8ef"/><path d="M27 41L29 47M33 39L33 44M17.500 52L25 50M18 60L25 62" stroke="#48443f" stroke-width="3" stroke-linecap="round"/>' },
  { name: 'Waffles', fur: '#a9adb8', tip: '#737786', mask: brow('#737786') },
  { name: 'Pudding', fur: '#fbf6ee', tip: '#4a4854', mask: '<path d="M46 39L57 32L55 52Q46 51 46 39Z" fill="#4a4854"/>' },
  { name: 'Soba', fur: '#737b90', tip: '#737b90', eye: '#f3c969' },
  { name: 'Fern', fur: '#f6cf94', tip: '#d9a45c', eye: '#8fc07a', mask: brow('#d9a45c') },
];

/** White bibs, socks and stripes for a standing cat, which the sleeping drawings do not have. */
const BODY: Record<string, { bib?: string; sock?: string; bars?: string; belly?: string }> = {
  Midna: { bars: '#4d3b2d' }, Lene: { sock: '#fdf8ef' }, Toby: { bib: '#fdf8ef', sock: '#fdf8ef' }, Cassian: { belly: '#4a3f42' }, Chego: { bib: '#fdf8ef', sock: '#fdf8ef', bars: '#5a4229' },
  Triscuit: { bib: '#fdf8ef', sock: '#fdf8ef', bars: '#48443f' }, Waffles: { bars: '#737786' }, Pudding: {}, Soba: { belly: '#8a92a6' }, Fern: { bars: '#d9a45c' },
};
type Kit = { back?: string; body: string; head: string; arm: string };
const star = (x: number, y: number, r: number, fill: string) => `<path d="M${Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; return `${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`; }).join('L')}Z" fill="${fill}"/>`;
const sun = (x: number, y: number, r: number) => `<g stroke="${INK}" stroke-width="2"><path d="M${Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8, q = i % 2 ? r * 0.68 : r; return `${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`; }).join('L')}Z" fill="#f3c04b"/><circle cx="${x}" cy="${y}" r="${r * 0.45}" fill="#fff0bd" stroke-width="1.500"/></g>`;
const paw = (x: number, y: number, fur: string) => `<ellipse cx="${x}" cy="${y}" rx="7" ry="6.500" fill="${fur}" ${line(2.6)}/>`;

/** Clothes and gear. "arm" is drawn separately, because it swings around 70, 80. */
function kit(id: HeroId, fur: string, c: string): Kit {
  switch (id) {
    case 'fighter': return {
      body: `<path d="M33 73Q50 62 67 73L65 93Q50 99 35 93Z" fill="#c3ced9" ${line()}/><path d="M50 68V95M37 82Q50 88 63 82" stroke="#8796a6" stroke-width="2.500" fill="none"/><path d="M34 91Q50 98 66 91L66 96Q50 103 34 96Z" fill="#8a5a3a" ${line(2)}/>
        <path d="M8 70Q22 72 36 68Q39 94 22 104Q5 94 8 70Z" fill="${c}" ${line()}/><path d="M13 75Q22 76 31 74Q32 91 22 98Q12 91 13 75Z" fill="none" stroke="#f1e4bd" stroke-width="2.200"/><ellipse cx="22" cy="88" rx="4.200" ry="3.500" fill="#f1e4bd"/><circle cx="17" cy="82.500" r="2" fill="#f1e4bd"/><circle cx="22" cy="80.500" r="2" fill="#f1e4bd"/><circle cx="27" cy="82.500" r="2" fill="#f1e4bd"/>`,
      head: `<path d="M50 12Q46 -8 66 -12Q84 -12 86 4Q74 -4 66 2Q60 6 57 13Z" fill="#c8443f" ${line()}/><path d="M29 31Q31 9 50 9Q69 9 71 31Q50 22 29 31Z" fill="#c3ced9" ${line()}/><path d="M50 9V25" stroke="#8796a6" stroke-width="4"/><path d="M36 17Q40 13 45 12.500" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M29 31Q50 22 71 31" stroke="#e6b84c" stroke-width="3.500" fill="none"/>`,
      arm: `<path d="M71 72L79 34L85 29L88 36L79 74Z" fill="#e4ebf1" ${line(2.6)}/><path d="M76 68L83 38" stroke="#aebccb" stroke-width="2"/><path d="M66 70L84 75" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M66 70L84 75" stroke="#e6b84c" stroke-width="4" stroke-linecap="round"/>${paw(73, 80, fur)}` };
    case 'wizard': return {
      body: `<path d="M34 70Q24 90 24 105Q50 111 76 105Q76 90 66 70Q50 62 34 70Z" fill="${c}" ${line()}/><path d="M43 68L50 78L57 68" fill="none" stroke="#f3c969" stroke-width="3.500" stroke-linejoin="round"/><path d="M26 98Q50 105 74 98" stroke="#f3c969" stroke-width="3" fill="none"/>${star(38, 88, 5, '#f3e3a0')}${star(60, 91, 4, '#f3e3a0')}${star(49, 96, 3, '#f3e3a0')}${paw(29, 84, fur)}`,
      head: `<path d="M31 18Q38 -12 66 -23Q60 -14 66 -9Q60 -8 69 18Z" fill="${c}" ${line()}/><ellipse cx="50" cy="19" rx="31" ry="7.500" fill="${c}" ${line()}/><path d="M33 13Q50 21 67.500 12.500L69 18Q50 25 31.500 18.500Z" fill="#f3c969"/>${star(50, 2, 6, '#f3e3a0')}`,
      arm: `<path d="M74 106L80 36" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M74 106L80 36" stroke="#9a6a42" stroke-width="3.600" stroke-linecap="round"/><circle cx="81" cy="28" r="12" fill="#ee7fa5" ${line()}/><path d="M71 24Q82 20 92 29M71 31Q82 27 90 35M77 17.500Q74 28 80 39" stroke="#fbc4d6" stroke-width="2" fill="none"/>${paw(76, 80, fur)}` };
    case 'ranger': return {
      back: `<path d="M62 60L80 56L84 88L68 92Z" fill="#8a5a3a" ${line(2.6)}/><path d="M66 58L64 44M72 57L72 42M78 56L80 43" stroke="${INK}" stroke-width="5"/><path d="M66 58L64 44M72 57L72 42M78 56L80 43" stroke="#f1e4bd" stroke-width="2.200"/>`,
      body: `<path d="M34 71Q27 86 30 98L38 93L44 100L50 94L56 100L62 93L70 98Q73 86 66 71Q50 62 34 71Z" fill="${c}" ${line()}/><path d="M36 71L63 91" stroke="${INK}" stroke-width="7.500"/><path d="M36 71L63 91" stroke="#a8703f" stroke-width="3.500"/><path d="M34 88Q50 93 66 88" stroke="#6b4426" stroke-width="4" fill="none"/>${paw(29, 84, fur)}`,
      head: `<path d="M29 27Q31 8 43 2Q50 -2 57 2Q69 8 71 27Q50 17 29 27Z" fill="${c}" ${line()}/><path d="M50 3Q47 9 50 15" stroke="#3b6f43" stroke-width="2.600" fill="none" stroke-linecap="round"/><path d="M23 28Q50 9 77 28Q75 34 70 32.500Q50 23 30 32.500Q25 34 23 28Z" fill="#3b6f43" ${line(2.4)}/><path d="M42 12Q36 -10 16 -14Q20 0 36 16Z" fill="#d8573f" ${line(2.4)}/><path d="M39 11Q32 -2 21 -10" stroke="#8e3327" stroke-width="1.800" fill="none"/>`,
      arm: `<path d="M70 44Q100 70 74 106" stroke="${INK}" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M70 44Q100 70 74 106" stroke="#b47a45" stroke-width="3.800" fill="none" stroke-linecap="round"/><path d="M70 44L74 106" stroke="#fff8e6" stroke-width="1.800"/><path d="M58 78L97 74" stroke="${INK}" stroke-width="3"/><path d="M95 69L105 73L96 79Z" fill="#dfe7ee" ${line(2)}/>${paw(83, 76, fur)}` };
    case 'rogue': return {
      back: `<path d="M34 64Q14 88 18 106L30 100L38 107H62L70 100L82 106Q86 88 66 64Z" fill="#7c2f46" ${line()}/>`,
      body: `<path d="M35 71Q30 88 33 99Q50 105 67 99Q70 88 65 71Q50 63 35 71Z" fill="#574a5c" ${line()}/><path d="M33 90Q50 96 67 90" stroke="${INK}" stroke-width="7.500" fill="none"/><path d="M33 90Q50 96 67 90" stroke="#c89a52" stroke-width="3.500" fill="none"/><rect x="45.500" y="88.500" width="9" height="8" rx="2" fill="#f3c969" ${line(2)}/><path d="M32 68Q50 80 68 68L64 76Q50 84 36 76Z" fill="${c}" ${line(2.6)}/>
        <path d="M22 84L10 62L8 56L15 59L28 80Z" fill="#dfe7ee" ${line(2.4)}/>${paw(27, 85, fur)}`,
      head: `<path d="M17 52L16 1L35 12Q50 8 65 12L84 1L83 52Q80 28 50 25Q20 28 17 52Z" fill="${c}" ${line()}/><path d="M22 23L22 11L31 17ZM78 23L78 11L69 17Z" fill="#7c2f46"/><path d="M17 52Q20 28 50 25Q80 28 83 52" fill="none" stroke="#d98197" stroke-width="2.500" transform="translate(0 -2.500)"/>`,
      arm: `<path d="M74 80L89 54L95 50L94 58L82 84Z" fill="#dfe7ee" ${line(2.4)}/><path d="M71 74L85 83" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M71 74L85 83" stroke="#c89a52" stroke-width="3" stroke-linecap="round"/>${paw(73, 84, fur)}` };
    case 'cleric': return {
      body: `<path d="M34 70Q25 90 26 105Q50 111 74 105Q75 90 66 70Q50 62 34 70Z" fill="#fff6df" ${line()}/><path d="M43 68L42 107M57 68L58 107" stroke="${c}" stroke-width="4.500"/><path d="M27 100Q50 107 73 100" stroke="${c}" stroke-width="3.500" fill="none"/>${sun(50, 84, 9)}<path d="M34 70Q50 80 66 70" stroke="#d2694f" stroke-width="6" fill="none" stroke-linecap="round"/>${paw(29, 84, fur)}`,
      head: `<path d="M26 31Q50 21 74 31" stroke="${INK}" stroke-width="8.500" fill="none" stroke-linecap="round"/><path d="M26 31Q50 21 74 31" stroke="${c}" stroke-width="4.500" fill="none" stroke-linecap="round"/>${sun(50, 22, 11)}`,
      arm: `<path d="M75 106L81 38" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M75 106L81 38" stroke="#f1dca0" stroke-width="3.600" stroke-linecap="round"/>${sun(82, 32, 15)}${paw(76, 80, fur)}` };
    case 'barbarian': return {
      body: `<path d="M32 86Q50 93 68 86L71 100L62 97L56 103L50 97L44 103L38 97L29 100Z" fill="#8a5a3a" ${line()}/><path d="M31 87Q50 95 69 87" stroke="#e6b84c" stroke-width="4" fill="none"/><path d="M28 74Q30 60 50 64Q70 60 72 74L66 72L63 79L57 74L50 80L43 74L37 79L34 72Z" fill="#6d4a35" ${line()}/><circle cx="50" cy="73" r="4" fill="#f1e4bd" ${line(2)}/>${paw(27, 85, fur)}`,
      head: `<path d="M25 33Q50 21 75 33L74 27Q50 15 26 27Z" fill="#c8443f" ${line(2.6)}/><path d="M74 28L90 20L87 29L93 35L76 32Z" fill="#c8443f" ${line(2.6)}/><path d="M23 52L31 54M23 57L30 58M77 52L69 54M77 57L70 58" stroke="#d64a3f" stroke-width="3.200" stroke-linecap="round"/>`,
      arm: `<path d="M70 100L84 34" stroke="${INK}" stroke-width="17" stroke-linecap="round"/><path d="M70 100L84 34" stroke="#dcbf8a" stroke-width="11.500" stroke-linecap="round"/><path d="M66 93L77 96M67.500 86L79 89M72 66L83 69M73.500 59L84.500 62M75 52L86 55M76.500 45L87.500 48" stroke="#a9834f" stroke-width="2.200"/><path d="M66 26L102 34L100 43L64 35Z" fill="${c}" ${line()}/><path d="M94 42Q99 52 94 58" stroke="${INK}" stroke-width="1.800" fill="none"/><circle cx="94" cy="61" r="4.500" fill="#ee7fa5" ${line(2)}/>${paw(74, 80, fur)}` };
    case 'druid': return {
      body: `<path d="M34 70Q25 88 27 103L35 97L42 106L50 98L58 106L65 97L73 103Q75 88 66 70Q50 62 34 70Z" fill="${c}" ${line()}/><path d="M38 78L42 92M50 74V92M62 78L58 92" stroke="#5c7629" stroke-width="2.600" stroke-linecap="round"/>${[[36, 72, 60], [43, 75, 25], [50, 76, 0], [57, 75, -25], [64, 72, -60]].map(([x, y, a]) => `<path transform="translate(${x} ${y}) rotate(${a})" d="M0 -7Q-6 1 0 9Q6 1 0 -7Z" fill="#a9c65a" ${line(2)}/>`).join('')}${paw(29, 84, fur)}`,
      head: `<path d="M34 17Q30 2 21 -4M31 6L20 7M66 17Q70 2 79 -4M69 6L80 7" stroke="${INK}" stroke-width="8" stroke-linecap="round" fill="none"/><path d="M34 17Q30 2 21 -4M31 6L20 7M66 17Q70 2 79 -4M69 6L80 7" stroke="#9a6a42" stroke-width="3.600" stroke-linecap="round" fill="none"/>
        ${[[28, 27, -50], [36, 21, -28], [45, 18, -8], [55, 18, 8], [64, 21, 28], [72, 27, 50]].map(([x, y, a], i) => `<path transform="translate(${x} ${y}) rotate(${a})" d="M0 6Q-7 -2 0 -11Q7 -2 0 6Z" fill="${i % 2 ? '#a9c65a' : c}" ${line(2)}/>`).join('')}<circle cx="50" cy="21" r="4.500" fill="#e2705f" ${line(2)}/>`,
      arm: `<path d="M75 106Q70 82 78 62Q82 50 78 40" stroke="${INK}" stroke-width="8.500" stroke-linecap="round" fill="none"/><path d="M75 106Q70 82 78 62Q82 50 78 40" stroke="#9a6a42" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M78 40Q62 38 60 24Q76 22 79 38Q80 18 97 18Q99 34 79 40Z" fill="#8fc05a" ${line(2.6)}/><path d="M66 28Q74 32 78 38Q84 28 92 23" stroke="#5c7629" stroke-width="2" fill="none"/>${paw(75, 81, fur)}` };
    case 'bard': return {
      body: `<path d="M34 71Q28 88 32 99Q50 105 68 99Q72 88 66 71Q50 62 34 71Z" fill="${c}" ${line()}/><path d="M42 80V99M50 80V101M58 80V99" stroke="#f3e3a0" stroke-width="3"/><path d="M31 70Q35 64 41 68Q45 63 50 68Q55 63 59 68Q65 64 69 70Q66 78 60 75Q55 80 50 75Q45 80 40 75Q34 78 31 70Z" fill="#fff6df" ${line(2.4)}/>${paw(29, 86, fur)}`,
      head: `<path d="M24 25Q16 4 46 1Q80 0 82 14Q82 24 70 25Q48 17 26 29Z" fill="#d2694f" ${line()}/><path d="M28 27Q48 17 70 25" stroke="#8e3f2d" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M68 10Q80 -16 100 -16Q98 2 74 14Z" fill="#fff6df" ${line(2.4)}/><path d="M72 11Q82 -4 94 -11" stroke="#c9b98c" stroke-width="1.800" fill="none"/>`,
      arm: `<path d="M60 88L97 60" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M60 88L97 60" stroke="#8a5a3a" stroke-width="4.500" stroke-linecap="round"/><path d="M92 55L103 60M95 64L101 68" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M38 92Q38 76 56 78Q68 80 69 89Q66 104 50 105Q38 104 38 92Z" fill="#dc9a4e" ${line()}/><circle cx="56" cy="90" r="5" fill="#6b4426"/><path d="M46 97L94 61M48 99L96 63" stroke="#fff6df" stroke-width="1.200"/>${paw(80, 74, fur)}` };
    case 'conjurer': return {
      body: `<path d="M34 70Q24 88 26 104L44 100L50 106L56 100L74 104Q76 88 66 70Q50 62 34 70Z" fill="${c}" ${line()}/><path d="M42 69L50 100L58 69Q50 64 42 69Z" fill="#fff6df" ${line(2.2)}/><path d="M41 70L50 74L41 79ZM59 70L50 74L59 79Z" fill="#f3c969" ${line(2)}/><circle cx="50" cy="84" r="1.800" fill="${INK}"/><circle cx="50" cy="91" r="1.800" fill="${INK}"/>
        <g ${line(2.2)}><path d="M8 104Q-4 100 0 90" fill="none"/><path d="M6 105Q8 88 22 89Q32 92 34 105Z" fill="#b7bcc8"/><circle cx="17" cy="88" r="5" fill="#f0a9b6"/><path d="M12 97H4M4 93V101" fill="none"/></g><circle cx="27" cy="98" r="1.900" fill="${INK}"/><circle cx="34" cy="104" r="2.200" fill="#dd7280"/>${paw(30, 82, fur)}`,
      head: `<path d="M34 17L31 -12Q50 -19 69 -12L66 17Z" fill="#4a3a5c" ${line()}/><path d="M33 7Q50 13 67 7L66 16Q50 22 34 16Z" fill="${c}"/><ellipse cx="50" cy="18" rx="27" ry="6.500" fill="#4a3a5c" ${line()}/><path d="M34 14.500Q50 21 66 14.500" stroke="${c}" stroke-width="4" fill="none"/><circle cx="62" cy="47.500" r="10" fill="#cfeaf2" fill-opacity=".3" stroke="#e6b84c" stroke-width="3"/><path d="M71 52Q78 60 74 70" stroke="#e6b84c" stroke-width="1.800" fill="none"/>`,
      arm: `<path d="M72 80L84 52" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M72 80L84 52" stroke="#e6b84c" stroke-width="3.800" stroke-linecap="round"/><g fill="none" stroke="${INK}" stroke-width="9"><circle cx="79" cy="38" r="8"/><circle cx="95" cy="45" r="8"/></g><g fill="none" stroke="#e6b84c" stroke-width="4.500"><circle cx="79" cy="38" r="8"/><circle cx="95" cy="45" r="8"/></g>${paw(73, 81, fur)}` };
    case 'monk': return {
      body: `<path d="M34 71Q26 88 29 103Q50 109 71 103Q74 88 66 71Q50 62 34 71Z" fill="${c}" ${line()}/><path d="M64 70L34 101" stroke="#f6d9a0" stroke-width="7"/><path d="M30 91Q50 98 70 91" stroke="${INK}" stroke-width="8.500" fill="none"/><path d="M30 91Q50 98 70 91" stroke="#7a3f2c" stroke-width="4.500" fill="none"/>${[[34, 71], [39, 76], [45, 79], [55, 79], [61, 76], [66, 71]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.600" fill="#9a5a34" ${line(1.8)}/>`).join('')}<circle cx="50" cy="81" r="4.600" fill="#d8573f" ${line(1.8)}/>${paw(27, 82, '#fff6df')}<path d="M21 81L33 84" stroke="#c9b98c" stroke-width="1.800"/>`,
      head: `<path d="M26 32Q50 21 74 32" stroke="${INK}" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M26 32Q50 21 74 32" stroke="#fff6df" stroke-width="5.500" fill="none" stroke-linecap="round"/><circle cx="50" cy="26.500" r="4" fill="#d8573f"/><path d="M75 31L92 26L88 34L95 41L77 36Z" fill="#fff6df" ${line(2.4)}/>`,
      arm: `<path d="M66 78L82 70" stroke="${INK}" stroke-width="16" stroke-linecap="round"/><path d="M66 78L82 70" stroke="${fur}" stroke-width="10.500" stroke-linecap="round"/><circle cx="86" cy="67" r="10" fill="#fff6df" ${line()}/><path d="M80 60L90 75M86 57.500L95 71" stroke="#c9b98c" stroke-width="2"/><circle cx="92" cy="63" r="2" fill="#f0a9b6"/><circle cx="93.500" cy="68" r="2" fill="#f0a9b6"/>` };
  }
}
/** Earned at the neck, worn by every hero over their clothes. */
const NECK = ['', `<path d="M50 72L37 65V79ZM50 72L63 65V79Z" fill="#e2607a" ${line(2.2)}/><circle cx="50" cy="72" r="3.400" fill="#fbc4d6" ${line(1.8)}/>`,
  `<path d="M34 69Q50 79 66 69" stroke="${INK}" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M34 69Q50 79 66 69" stroke="#3f86c8" stroke-width="4.200" fill="none" stroke-linecap="round"/><circle cx="50" cy="78" r="5" fill="#f3c04b" ${line(2)}/><path d="M50 79V82" ${line(1.8)}/>`,
  `<path d="M40 68L50 82L60 68" stroke="${INK}" stroke-width="7.500" fill="none"/><path d="M40 68L50 82L60 68" stroke="#7a5cc0" stroke-width="3.800" fill="none"/><circle cx="50" cy="85" r="7.500" fill="#f3c04b" ${line(2.2)}/><path d="M50 80.500L51.500 83.500L54.500 84L52.300 86L53 89L50 87.500L47 89L47.700 86L45.500 84L48.500 83.500Z" fill="#fff6d8"/>`];
let neck = 0;
export const dress = (n: number) => { neck = n; };
const CAPES = ['#eab23c', '#3fa99b'];
export type HeroPart = 'back' | 'body' | 'head' | 'blep' | 'shut' | 'arm'; // blep: the head with its tongue out
export const sticksOut = (id: HeroId) => !!COATS.find(c => c.name === HEROES[id].cat)!.over;
/** branch: -1 before the specialty, then 0 or 1, which adds a gold or teal cape. */
export function heroPart(id: HeroId, part: HeroPart, branch = -1): string {
  const h = HEROES[id], coat = COATS.find(c => c.name === h.cat)!, { fur, tip, ink = INK, eye = '#fff3dc', mask = '', over = '', fluffy } = coat, b = BODY[h.cat], k = kit(id, b.sock ?? fur, h.color);
  if (part === 'arm') return k.arm;
  if (part === 'back') {
    const tail = fluffy ? 'M62 96Q88 104 96 86Q104 66 88 56' : 'M62 96Q90 102 92 80Q92 66 84 60', w = fluffy ? 18 : 11;
    return `${branch >= 0 ? `<path d="M36 64Q12 84 12 106Q30 100 50 107Q70 100 88 106Q88 84 64 64Z" fill="${CAPES[branch]}" ${line()}/>` : ''}<path d="${tail}" stroke="${INK}" stroke-width="${w + 5.5}" fill="none" stroke-linecap="round"/><path d="${tail}" stroke="${fur}" stroke-width="${w}" fill="none" stroke-linecap="round"/>${tip !== fur ? `<path d="${fluffy ? 'M96 72Q95 62 88 56' : 'M91 73Q90 65 84 60'}" stroke="${tip}" stroke-width="${w}" fill="none" stroke-linecap="round"/>` : ''}${k.back ?? ''}`;
  }
  if (part === 'body') return `<ellipse cx="39" cy="103" rx="9.500" ry="6" fill="${b.sock ?? fur}" ${line()}/><ellipse cx="61" cy="103" rx="9.500" ry="6" fill="${b.sock ?? fur}" ${line()}/>
    <path d="M34 70Q28 90 34 102Q50 107 66 102Q72 90 66 70Q50 62 34 70Z" fill="${fur}" ${line()}/>${b.bib || b.belly ? `<ellipse cx="50" cy="83" rx="10" ry="15" fill="${b.bib ?? b.belly}"/>` : ''}${b.bars ? `<path d="M33 78L39 79M32 85L38 86M67 78L61 79M68 85L62 86" stroke="${b.bars}" stroke-width="3" stroke-linecap="round"/>` : ''}${k.body}${NECK[neck] ?? ''}`;
  const head = fluffy ? 'M17 49L15 28L29 37Q37 34 45 37L59 28L57 49L61 55L57 58L58 64L50 67L45 72L37 71L29 72L24 67L16 64L17 58L13 55Z' : 'M17 51L16 30L29 38Q37 35 45 38L58 30L57 51Q58 70 37 71Q16 70 17 51Z';
  const open = (x: number) => `<circle cx="${x}" cy="56" r="5.200" fill="${eye}" stroke="${INK}" stroke-width="1.500"/><ellipse cx="${x + 0.6}" cy="56" rx="2.300" ry="3.200" fill="#1d1a20"/><circle cx="${x + 1.6}" cy="54.300" r="1.100" fill="#fff"/>`;
  const eyes = part !== 'shut' ? open(28) + open(46) : `<path d="M23 56Q28 61 32 56M42 56Q46 61 51 56" stroke="${ink}" stroke-width="2.800" fill="none" stroke-linecap="round"/>`;
  const ears = `<path d="M20 38L20 34.500L25 38ZM54 38L54 34.500L49 38Z" fill="#f0a9b6" opacity=".8"/>`;
  return `<g transform="translate(1.900 -25) scale(1.300)"><path d="${head}" fill="${fur}"/>${mask}${ears}<path d="${head}" fill="none" ${line(2.4)}/>${eyes}<path d="M34 61.500H40L37 65Z" fill="#dd7280"/><path d="M37 65V67M37 67Q33.500 69.500 31 67M37 67Q40.500 69.500 43 67" stroke="${fur === '#383034' ? '#8d7b80' : INK}" stroke-width="1.300" fill="none" stroke-linecap="round"/>${part === 'blep' ? over : ''}</g>${k.head}`;
}
export const HERO_BOX = { x: -10, y: -26, w: 124, h: 140 };
export const heroWhole = (id: HeroId, branch = -1, shut = false, blep = false) => (['back', 'body', shut ? 'shut' : blep ? 'blep' : 'head', 'arm'] as const).map(p => heroPart(id, p, branch)).join('');
export const heroPicture = (id: HeroId, branch = -1, blep = false) => `<svg viewBox="-10 -26 124 140" aria-hidden="true">${heroWhole(id, branch, false, blep)}</svg>`;
/** Just the face, for buttons. */
export const heroFace = (id: HeroId, blep = false) => `<svg viewBox="3 -26 100 104" aria-hidden="true">${heroPart(id, blep ? 'blep' : 'head')}</svg>`;
