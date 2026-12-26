// The second house: the Lamp House on the far shore. Six rooms, each repair with a "before" and an "after" drawing, and the outside.
import { C, INK, L, book, box, daisy, flame, g, line, oval, p, picture, pot, ring, spool, tulip, yarn } from './art.ts';
import { cat } from './people.ts';
import type { Pair } from './house.ts';
const slim = `stroke="${INK}" stroke-width="1.500" stroke-linejoin="round"`;
const GREY = '#8d8580', DULL = '#a99c90', ASH = '#6f6766';
const web = (x: number, y: number, s = 1, flip = 1) => `<g transform="translate(${x} ${y}) scale(${s * flip} ${s})"><path d="M0 0H30M0 0V30M0 0L22 22M0 12Q8 10 12 0M0 22Q16 20 22 0" fill="none" stroke="#fff" stroke-width="1.200" opacity=".5"/></g>`;
const each = <T,>(list: T[], draw: (x: T, i: number) => string) => list.map(draw).join('');
/** An item from the board, as furniture: its feet stand on `y`. */
const item = (k: Parameters<typeof picture>[0], n: number, x: number, y: number, size: number) => picture(k, n).replace('<svg', `<svg x="${x - size / 2}" y="${y - size * 0.93}" width="${size}" height="${size}"`);
const spokes = (x: number, y: number, r: number, n: number, colour: string, w = 1.500) => line(Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2; return `M${x} ${y}L${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`; }).join(''), colour, w);
const cog = (x: number, y: number, r: number, c: string) => { let d = ''; const n = Math.round(r * 0.9); for (let i = 0; i < n; i++) for (const [k, q] of [[0, r], [0.25, r + 3], [0.5, r + 3], [0.75, r]]) { const a = ((i + k) / n) * Math.PI * 2; d += `${d ? 'L' : 'M'}${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`; } return p(d + 'Z', c, slim) + ring(x, y, r * 0.35, INK, ''); };
const chair = (x: number, y: number, c: string) => p(`M${x - 6.500} ${y}V${y - 38}Q${x} ${y - 44} ${x + 6.500} ${y - 38}V${y}`, c, slim) + line(`M${x - 2} ${y - 34}V${y - 6}M${x + 2} ${y - 34}V${y - 6}`, INK, 1.200);

export const THINGS2: Record<string, Pair> = {
  // The Far Shore
  landing: [
    () => box(22, 48, 98, 126, 3, ASH) + box(30, 56, 82, 118, 0, '#5d5757', slim) + line('M71 56V172', INK, 2) + p('M18 74L124 86V98L18 86Z', DULL) + p('M20 142L122 118V130L20 154Z', DULL) + ring(24, 81, 1.500, INK, '') + ring(117, 91, 1.500, INK, '') + web(31, 57),
    () => box(22, 48, 98, 126, 3, C.wood) + `<path d="M30 56H112V172H30Z" fill="#bfe3ea"/><path d="M30 122H112V172H30Z" fill="#5fa6b4"/>` + line('M36 136H50M62 150H80M44 162H58M92 140H104', '#d5eef0', 2) + `<circle cx="98" cy="72" r="8" fill="#ffe08a"/>` + p('M50 126H92L86 137H56Z', C.rust, slim) + box(62, 115, 20, 11, 2, C.cream, slim) + line('M72 115V98', INK, 2) + p('M72 98L86 103L72 108Z', C.gold, slim) + `<path d="M30 56H112V172H30Z" fill="none" ${L}/>` + p('M30 56L12 64V184L30 172Z', C.teal) + p('M112 56L130 64V184L112 172Z', C.teal) + ring(18, 122, 2.500, C.gold, slim) + ring(124, 122, 2.500, C.gold, slim),
  ],
  rail: [
    () => `<g transform="rotate(9 140 48)">${box(140, 44, 82, 7, 2, DULL)}</g>` + line('M152 38V44M214 32V38', INK, 2) + p('M186 78L190 66L194 78Z', GREY, slim),
    () => '<g transform="translate(0 -20)">' + box(136, 38, 92, 8, 3, C.wood) + line('M150 46V54M170 46V54M191 46V54M213 46V54', INK, 2.400) + item('notion', 3, 150, 80, 30) + item('floss', 6, 171, 81, 28) + line('M191 54V62', C.wood, 4) + p('M185 62H197L195 78H187Z', C.gold, slim) + line('M189 66V76M193 66V76', '#c08520', 1.200) + g(213, 63, 0.9, spool(C.rust)) + '</g>',
  ],
  clock: [
    () => p('M160 172V98Q160 84 175 84Q190 84 190 98V172Z', DULL) + ring(175, 103, 10, '#c9c0b4', slim) + line('M175 103V97M175 103L179 105', ASH, 1.600) + box(166, 120, 18, 38, 1, ASH, slim) + web(161, 90, 0.7) + line('M157 172H193', INK, 4),
    () => p('M158 172V98Q158 80 175 80Q192 80 192 98V172Z', C.wood) + ring(175, 76, 3.500, C.gold, slim) + ring(175, 101, 12, C.cream) + line('M175 101V93M175 101L181 104', INK, 2) + `<circle cx="175" cy="101" r="8.800" fill="none" stroke="${C.dark}" stroke-width="1.200" stroke-dasharray="1.200 3.400"/>` + box(165, 119, 20, 40, 2, C.dark, slim) + `<g class="swing">${line('M175 119V145', C.gold, 2)}${ring(175, 148, 5, C.gold, slim)}</g>` + box(153, 167, 44, 8, 2, C.dark),
  ],
  stair: [
    () => line('M282 0V174', INK, 9) + line('M282 0V174', GREY, 4) + each([[0, 160], [1, 116], [2, 60]], ([i, y]) => p(`M282 ${y}L${i % 2 ? 244 : 318} ${y - 4}L${i % 2 ? 246 : 316} ${y + 5}L282 ${y + 6}Z`, DULL)) + p('M236 176L268 168L272 178L242 186Z', DULL, slim) + web(286, 8, 0.8),
    () => each([0, 1, 2, 3, 4, 5, 6, 7, 8], i => { const y = 166 - i * 20, w = [44, 30, 8, -24, -42, -34, -8, 26, 42][i], x = 282; return p(`M${x - Math.sign(w) * 4} ${y}H${x + w}V${y + 8}H${x - Math.sign(w) * 4}Z`, i > 1 && i < 6 ? '#9a6238' : C.wood) + line(`M${x + w} ${y}V${y - 26}`, INK, 2); }) + line('M326 140Q316 116 290 100Q252 86 240 60Q244 34 274 20Q312 6 324 -20', INK, 5) + line('M326 140Q316 116 290 100Q252 86 240 60Q244 34 274 20Q312 6 324 -20', C.gold, 2) + line('M282 -4V174', INK, 9) + line('M282 -4V174', C.rust, 4) + oval(282, 175, 22, 5, C.dark),
  ],
  // The Glass Garden
  glass: [
    () => box(12, 8, 316, 118, 2, '#9fb0ab') + p('M76 8H138V66H76Z', '#7d8f8c', '') + p('M202 66H264V126H202Z', '#7d8f8c', '') + p('M264 8H328V66H264Z', '#7d8f8c', '') + line('M20 20L44 46L36 60M150 80L168 104M220 18L236 34', '#e8efec', 1.600) + line('M76 8V126M138 8V126M202 8V126M264 8V126M12 66H328', INK, 5) + line('M76 8V126M138 8V126M202 8V126M264 8V126M12 66H328', GREY, 2) + g(-48, 20, 1, p('M282 158H302L299 176H285Z', '#9aa4ae') + `<path d="M283 158Q292 142 301 158" fill="none" stroke="${INK}" stroke-width="2"/>`),
    () => box(12, 8, 316, 118, 2, '#c5e8ee') + `<circle cx="296" cy="34" r="12" fill="#ffe08a"/><path d="M12 104Q80 78 150 98T328 92V126H12Z" fill="#a9cf9b"/><path d="M28 40Q34 28 46 34Q56 26 64 38Q66 46 56 46H34Q26 46 28 40ZM160 34Q166 24 176 30Q186 24 192 36Q192 42 184 42H166Q158 42 160 34Z" fill="#fff" opacity=".9"/>` + line('M76 8V126M138 8V126M202 8V126M264 8V126M12 66H328', INK, 5.500) + line('M76 8V126M138 8V126M202 8V126M264 8V126M12 66H328', C.cream, 2.600) + `<rect x="12" y="8" width="316" height="118" rx="2" fill="none" stroke="${C.cream}" stroke-width="3"/>` + line('M22 30L34 18M150 90L162 78M216 28L228 16', '#fff', 3),
  ],
  beds: [
    () => p('M22 148H148L144 180H26Z', GREY) + p('M28 148Q46 140 66 146T106 145T142 148Z', '#6b5648') + line('M40 146L64 112M34 108L70 124', INK, 5) + line('M40 146L64 112', DULL, 2.400),
    () => each([34, 52, 70, 88, 106, 124, 138], (x, i) => line(`M${x} 150V${i % 2 ? 128 : 122}M${x} 146Q${x - 8} 142 ${x - 7} 134M${x} 146Q${x + 8} 142 ${x + 7} 134`, '#6f9a57', 2.400) + g(x, i % 2 ? 122 : 116, 0.78, i % 3 === 1 ? daisy([C.cream, C.rose][i % 2]) : tulip([C.rust, C.gold, C.plum, C.rose][i % 4], false))) + p('M18 148H152L147 182H23Z', C.wood) + line('M22 160H149M24 171H147', C.dark, 1.500) + box(14, 144, 142, 7, 3, '#d79a5f'),
  ],
  fountain: [
    () => p('M166 152H234Q232 174 214 176H186Q168 174 166 152Z', GREY) + box(194, 126, 12, 26, 2, GREY) + oval(200, 126, 18, 5, GREY) + line('M176 160Q182 168 180 174', ASH, 1.500) + each([[178, 150], [214, 149], [226, 153], [204, 122]], ([x, y]) => g(x, y, 0.7, p('M-8 0Q0 -7 8 0Q0 6 -8 0Z', '#a7794c', slim), x)),
    () => `<path d="M200 104Q178 104 180 138M200 104Q222 104 220 138M200 104V122" fill="none" stroke="#8fd0dc" stroke-width="3.500" stroke-linecap="round"/>` + p('M160 150H240Q238 176 218 180H182Q162 176 160 150Z', '#dfe3e0') + oval(200, 150, 40, 8, '#6db4c4') + box(195, 122, 10, 27, 2, '#dfe3e0') + oval(200, 122, 22, 5.500, '#dfe3e0') + oval(200, 121, 16, 3, '#6db4c4', '') + g(180, 150, 1, p('M-6 0Q0 -5 5 0L10 -3V3L5 0Q0 5 -6 0Z', '#f08a3c', slim)) + g(220, 152, -1, p('M-6 0Q0 -5 5 0L10 -3V3L5 0Q0 5 -6 0Z', '#f08a3c', slim)) + line('M176 166H224', '#b9c4c2', 2),
  ],
  lemon: [
    () => p('M288 172Q286 108 308 104Q332 106 332 172Q318 164 310 172Q300 164 288 172Z', '#ddd2c4') + line('M270 156V126M270 138L260 124M270 134L281 120', INK, 5) + line('M270 156V126M270 138L260 124M270 134L281 120', '#8a6f5d', 2) + each([[258, 119], [283, 115], [270, 116]], ([x, y]) => ring(x, y, 8, '#a7ab7c', slim)) + pot(270, 158, 10, GREY) + line('M266 162L270 170L268 176', INK, 1.300),
    () => item('press', 1, 308, 178, 50) + line('M268 150V104', INK, 9) + line('M268 150V104', C.wood, 5) + each([[248, 100], [288, 98], [268, 74], [254, 82], [284, 80], [268, 100]], ([x, y]) => ring(x, y, 17, '#7ea868')) + each([[248, 100], [288, 98], [268, 74], [254, 82], [284, 80], [268, 98]], ([x, y]) => ring(x, y, 15.800, '#7ea868', '')) + each([[246, 106], [262, 84], [288, 102], [274, 108], [280, 72]], ([x, y]) => oval(x, y, 5, 6.500, '#f7d54a', slim)) + pot(268, 154, 19, C.rust) + line('M254 164H282', C.gold, 2.400),
  ],
  // The Bindery
  type: [
    () => box(18, 98, 62, 76, 2, ASH) + each([0, 1, 2, 3], r => box(23, 104 + r * 17, r === 2 ? 60 : 52, 13, 1, '#5d5555', slim)) + p('M30 90L42 88L43 98H31Z', GREY, slim) + web(19, 99, 0.7) + p('M84 178L92 172L98 180L90 184Z', GREY, slim),
    () => box(16, 92, 66, 82, 3, C.teal) + each([0, 1, 2, 3], r => box(22, 98 + r * 18, 54, 14, 2, '#246a66', slim) + ring(49, 105 + r * 18, 2.200, C.gold, slim)) + box(20, 84, 58, 9, 1, C.dark, slim) + each(['K', 'E', 'T'], (t, i) => box(23 + i * 18, 67, 15, 17, 2, C.gold, slim) + `<text x="${30.500 + i * 18}" y="80.500" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="13" fill="${INK}">${t}</text>`),
  ],
  papers: [
    () => line('M92 26Q140 60 176 50', '#8a7a78', 2) + line('M250 24V58', '#8a7a78', 2) + p('M116 44L140 52L132 82L110 74Z', '#cfc4b2', slim) + p('M204 94L226 90L230 104L208 108Z', '#cfc4b2', slim),
    () => line('M84 24Q160 40 240 20', INK, 2) + each([C.rose, C.sky, C.gold, C.sage, C.plum], (c, i) => { const x = 90 + i * 28.500, y = 28 + [3, 5, 5.500, 4, 1][i]; return `<g>${box(x, y, 24, 38, 1, c, slim)}<path d="M${x + 2} ${y + 10}q5 -7 10 0t10 0M${x + 2} ${y + 19}q5 -7 10 0t10 0M${x + 2} ${y + 28}q5 -7 10 0t10 0" fill="none" stroke="#fff" stroke-width="1.800" opacity=".8"/>${box(x + 3, y - 4, 4, 8, 1, C.wood, slim)}${box(x + 17, y - 4, 4, 8, 1, C.wood, slim)}</g>`; }),
  ],
  bench: [
    () => `<g transform="rotate(-3 170 172)">${line('M112 130V174M226 130V174', INK, 8)}${line('M112 130V174M226 130V174', GREY, 4)}${box(100, 122, 138, 10, 2, DULL)}</g>` + p('M132 118L154 112L160 121L138 126Z', '#cfc4b2', slim) + web(116, 131, 0.8),
    () => line('M106 130V175M222 130V175', INK, 9) + line('M106 130V175M222 130V175', C.wood, 5) + box(108, 156, 112, 6, 2, C.dark, slim) + item('fabric', 3, 142, 157, 24) + item('book', 6, 196, 157, 24) + box(94, 120, 140, 11, 3, C.wood) + item('bound', 3, 120, 121, 34) + p('M156 106H172L170 120H158Z', C.sky, slim) + line('M163 106L159 90M167 106L172 92', INK, 2.600) + p('M156 90H162L161 82H157Z', C.rust, slim) + p('M170 92L176 93L176 85L172 84Z', C.gold, slim) + item('press', 1, 206, 121, 46),
  ],
  cupboard: [
    () => box(256, 34, 70, 140, 3, ASH) + box(261, 40, 29, 128, 1, '#5d5555', slim) + box(292, 40, 29, 128, 1, '#5d5555', slim) + `<path d="M280 98Q291 88 302 98M280 104Q291 94 302 104" fill="none" stroke="${INK}" stroke-width="3"/>` + box(284, 100, 14, 13, 2, '#9a8a62', slim) + web(258, 36, 0.8),
    () => box(256, 34, 70, 140, 3, C.dark) + each([0, 1, 2, 3], r => each([C.rust, C.teal, C.gold, C.rose, C.navy, C.sage, C.cream, C.plum], (_, i) => { const c = [C.rust, C.teal, C.gold, C.rose, C.navy, C.sage, C.cream, C.plum][(i * 3 + r) % 8], h = 19 + ((i * 5 + r * 3) % 7); return `<rect x="${262 + i * 7.300}" y="${66 + r * 33 - h}" width="6.400" height="${h}" rx="1" fill="${c}" ${slim}/>`; }) + line(`M259 ${67 + r * 33}H323`, C.wood, 3)) + p('M256 34L238 42V182L256 174Z', C.wood) + p('M326 34L338 40V180L326 174Z', C.wood) + ring(243, 110, 2, C.gold, slim) + p('M250 28H332V36H250Z', C.wood),
  ],
  // The Signal Room
  drawer: [
    () => box(20, 114, 78, 60, 2, ASH) + box(26, 120, 66, 14, 1, '#5d5555', slim) + `<g transform="rotate(4 60 145)">${box(24, 138, 70, 15, 1, '#5d5555', slim)}</g>` + box(26, 157, 66, 13, 1, '#5d5555', slim) + web(22, 116, 0.7),
    () => box(18, 108, 82, 66, 3, C.wood) + box(25, 114, 68, 13, 2, C.dark, slim) + ring(59, 120.500, 2.200, C.gold, slim) + box(25, 156, 68, 13, 2, C.dark, slim) + ring(59, 162.500, 2.200, C.gold, slim) + g(36, 134, 0.62, yarn(C.teal, 13)) + g(59, 133, 0.6, book(C.rust, 13, 26)) + g(80, 134, 0.75, spool(C.gold)) + p('M20 137H98L102 154H16Z', '#c9853f') + line('M50 146H68', C.gold, 4),
  ],
  chart: [
    () => ring(59, 58, 33, '#b8aa95') + `<g opacity=".45">${spokes(59, 58, 32, 9, INK, 1.300)}</g>` + web(33, 34, 0.9) + p('M74 74L92 78L82 90Z', '#93b0bd', ''),
    () => ring(59, 58, 39, C.gold) + ring(59, 58, 33, C.cream, slim) + spokes(59, 58, 33, 9, C.dark, 1.300) + ring(59, 58, 6, C.rust, slim) + each([0, 1, 2, 3, 4, 5, 6, 7], i => { const a = ((i + 0.5) / 9) * Math.PI * 2 - Math.PI / 2, x = 59 + Math.cos(a) * 21, y = 58 + Math.sin(a) * 21; return g(x, y, 0.8, [
      ring(-2, -3, 2.600, C.gold, slim) + ring(3, -3, 2.600, C.gold, slim) + line('M0 -1V6', INK, 1.800), // clock key
      box(-4, -3, 8, 8, 1, C.teal, slim) + line('M4 0L8 -5M-4 0Q-8 0 -5 4', INK, 1.500), // watering can
      box(-5, -4, 10, 9, 1.500, C.rose, slim) + line('M-5 -1H5', INK, 1.200), // biscuit tin
      line('M0 -8V1', C.wood, 2) + p('M-4 1H4L5 7H-5Z', C.gold, slim), // broom
      line('M4 6L0 1', INK, 1.800) + ring(-2, -3, 4.500, C.sky, slim), // duster
      box(-7, -3, 14, 6, 3, C.wood, slim) + ring(5, 0, 2, C.paper, slim), // log
      line('M-5 5L5 -5', INK, 1.800) + line('M5 -5Q8 3 0 5', C.rust, 1.500), // needle
      box(-5, -5, 10, 10, 1, C.sky, slim) + line('M0 -5V5M-5 0H5', INK, 1.200)][i]); }), // open window
  ],
  map: [
    () => p('M118 26L212 22L208 78L184 74L176 96L122 92Z', '#b8aa95') + line('M136 40Q152 52 146 72M168 34Q176 48 196 50', GREY, 2) + web(120, 28, 0.8),
    () => box(112, 20, 108, 82, 3, C.wood) + box(118, 26, 96, 70, 0, '#8cc3ce', slim) + p('M118 26H168Q160 40 146 40Q148 54 134 56Q136 72 118 76Z', '#b9cf93', slim) + p('M214 96H176Q178 82 192 80Q190 66 204 62L214 58Z', '#b9cf93', slim) + `<path d="M146 50Q166 62 184 78" fill="none" stroke="#fff" stroke-width="1.800" stroke-dasharray="4 3"/>` + each([[124, 34], [136, 32], [150, 32], [126, 48], [138, 46], [124, 64], [200, 72], [206, 86]], ([x, y]) => line(`M${x} ${y}V${y + 5}`, INK, 1.200) + ring(x, y, 2.300, C.rust, `stroke="${INK}" stroke-width="1"`)) + p('M182 90L186 78L190 90Z', C.cream, slim) + ring(186, 77, 1.800, C.gold, slim),
  ],
  scope: [
    () => box(236, 26, 88, 78, 4, '#7f97a5') + line('M280 28V102M238 64H322', INK, 3) + web(238, 28, 0.8) + `<g transform="rotate(38 270 150)">${box(238, 142, 62, 12, 3, ASH)}</g>` + line('M262 176L284 150M300 178L282 152', INK, 5),
    () => box(236, 26, 88, 78, 4, '#bfe3ea') + `<path d="M238 78H322V102H238Z" fill="#5fa6b4"/>` + p('M286 78L288 64H296V58L304 52L312 58V78Z', '#c98d6a', slim) + ring(303, 66, 3, '#ffe08a', slim) + line('M280 28V102M238 64H322', C.cream, 3.500) + `<rect x="236" y="26" width="88" height="78" rx="4" fill="none" stroke="${C.dark}" stroke-width="5"/>` + line('M272 132L254 178M272 132L292 178M272 132V174', INK, 6) + line('M272 132L254 178M272 132L292 178M272 132V174', C.wood, 2.600) + `<g transform="rotate(-24 272 126)">${box(238, 120, 32, 11, 3, C.gold)}${box(266, 118, 34, 15, 3, C.gold)}${box(298, 115, 9, 21, 3, C.dark)}${box(232, 122, 7, 7, 2, C.dark)}</g>`,
  ],
  // Supper for Everybody
  hearth: [
    () => box(16, 66, 92, 108, 2, GREY) + box(32, 96, 60, 78, 2, '#2d242b') + box(8, 58, 108, 11, 2, ASH) + p('M44 172L60 160L76 172Z', ASH, slim) + web(33, 97) + line('M26 80H40M70 82H90M22 120H30M96 140H104', ASH, 2),
    () => box(16, 66, 92, 108, 2, '#c07a5c') + line('M18 82H106M18 98H32M18 114H32M18 130H32M18 146H32M18 162H32M92 98H106M92 114H106M92 130H106M92 146H106M92 162H106M40 68V82M70 68V82M98 82V98M26 82V98', '#a05f45', 1.600) + p('M32 174V112Q32 94 62 94Q92 94 92 112V174Z', '#2d242b') + `<g class="flame">${p('M42 168Q34 144 50 134Q50 146 58 142Q54 122 70 114Q68 132 80 138Q90 150 82 168Z', '#f08a3c', '')}${p('M54 168Q50 152 60 146Q64 154 68 144Q76 156 72 168Z', '#ffd866', '')}</g>` + line('M42 172L80 164M44 164L82 172', INK, 8) + line('M42 172L80 164M44 164L82 172', C.wood, 4) + box(8, 58, 108, 11, 3, C.dark) + item('light', 3, 26, 59, 26) + item('bloom', 5, 98, 59, 30) + g(62, 50, 0.8, ring(0, 0, 8, C.cream) + line('M0 0V-5M0 0L4 2', INK, 1.600)) + oval(66, 194, 48, 8, C.teal) + oval(66, 194, 38, 5, C.cream, '') + g(66, 198, 0.72, cat()),
  ],
  chairs: [
    () => `<g transform="rotate(-14 140 150)">${chair(140, 150, DULL)}</g><g transform="rotate(16 178 150)">${chair(178, 150, GREY)}</g>${p('M206 146V112L216 108V146Z', DULL, slim)}<g transform="rotate(70 240 136)">${chair(244, 150, GREY)}</g>`,
    () => each([0, 1, 2, 3, 4, 5, 6, 7, 8], i => chair(130 + i * 16, 150, [C.rust, C.gold, C.teal, C.rose, C.sage, C.navy, C.plum, C.sky, C.cream][i])),
  ],
  longtable: [
    () => p('M122 184Q120 146 130 138Q196 128 262 138Q276 146 274 184Q262 176 250 184Q236 176 222 184Q208 176 194 184Q180 176 166 184Q152 176 138 184Q130 178 122 184Z', '#ddd2c4'),
    () => '<g transform="translate(6 0) scale(.955 1)">' + line('M134 150V190M264 150V190', INK, 8) + line('M134 150V190M264 150V190', C.wood, 4) + p('M118 142H280L284 168Q272 162 262 169Q250 162 238 169Q226 162 214 169Q202 162 190 169Q178 162 166 169Q154 162 142 169Q130 162 114 168Z', C.cream) + line('M118 153Q198 149 282 153', C.rust, 2) + item('light', 3, 199, 143, 26) + each([[136, C.sky], [160, C.rose], [238, C.sage], [264, C.sky]], ([x, c]) => oval(x as number, 142, 9, 3, c as string, slim)) + ring(136, 138.500, 3, '#d79a5f', slim) + ring(160, 138.500, 3, C.rust, slim) + ring(238, 138.500, 3, '#d79a5f', slim) + ring(264, 138.500, 3, C.rust, slim) + p('M172 142Q171 131 180 131Q189 131 188 142Z', C.teal, slim) + line('M188 135L193 132', INK, 2) + p('M212 142V133H228V142Z', C.gold, slim) + line('M212 137H228', C.cream, 1.600) + '</g>',
  ],
  piano: [
    () => box(290, 104, 44, 70, 2, ASH) + p('M282 134H334V144H282Z', GREY) + line('M286 144V174', INK, 4) + box(294, 110, 36, 18, 1, '#5d5555', slim) + web(291, 105, 0.8) + line('M288 134V139M296 134V139M302 134V139', INK, 1.500),
    () => box(290, 98, 44, 76, 3, C.plum) + box(295, 106, 34, 20, 2, '#6d4569', slim) + p('M302 124V109H322V124Z', C.cream, slim) + line('M306 113H318M306 117H318M306 121H314', INK, 1) + p('M280 134H334V145H280Z', C.plum) + box(281, 132, 53, 5, 0, C.cream, slim) + line('M286 132V135M291 132V135M296 132V135M301 132V135M306 132V135M311 132V135M316 132V135M321 132V135M326 132V135', INK, 2) + line('M285 145V174', INK, 5) + line('M285 145V174', C.plum, 2) + item('bloom', 4, 318, 100, 30) + item('light', 2, 300, 100, 24),
  ],
  // The Lamp Room
  gallery: [
    () => line('M0 132H92M124 140L150 150M232 132H262M300 126H340', INK, 5) + line('M0 132H92M124 140L150 150M232 132H262M300 126H340', GREY, 2) + line('M14 132V172M50 132V172M86 134L94 172M240 132V172M330 128V172M290 172L304 140', INK, 3.500),
    () => line('M0 128H340M0 146H340', INK, 6) + line(Array.from({ length: 15 }, (_, i) => `M${10 + i * 23} 128V172`).join(''), INK, 4) + line('M0 128H340M0 146H340', C.cream, 2.600) + each(Array.from({ length: 15 }, (_, i) => 10 + i * 23), x => ring(x, 126, 3, C.gold, slim)) + item('bloom', 7, 38, 186, 44) + box(262, 156, 60, 8, 3, C.wood) + line('M270 164V182M314 164V182', INK, 5) + item('wool', 7, 292, 158, 26),
  ],
  beacon: [
    () => line('M158 96V84M170 98V82M182 96V84', ASH, 3),
    () => `<g class="glow"><path d="M170 80L-175 4V156Z" fill="#ffeaa0" opacity=".45"/><path d="M170 80L515 4V156Z" fill="#ffeaa0" opacity=".45"/><circle cx="170" cy="82" r="34" fill="#fff3c4" opacity=".75"/></g>` + each([0, 1, 2, 3, 4, 5, 6, 7, 8], i => { const a = (i / 9) * Math.PI * 2 - Math.PI / 2; return flame(170 + Math.cos(a) * 19, 82 + Math.sin(a) * 19, 0.62); }),
  ],
  lens: [
    () => p('M132 128Q118 80 144 38H196Q222 80 208 128Z', '#8d9693', `${L} fill-opacity=".72"`) + line('M128 66H212M125 84H215M128 104H211', ASH, 2) + web(143, 42, 1.100) + p('M136 38H204L190 24H150Z', ASH) + line('M196 60L186 78L198 92', '#dfe6e4', 1.600),
    () => p('M130 128Q114 80 142 38H198Q226 80 210 128Z', '#dff4f2', `${L} fill-opacity=".3"`) + `<g fill="none" stroke="#e9fbf8" stroke-width="2.400" opacity=".9"><circle cx="170" cy="82" r="28"/><circle cx="170" cy="82" r="36"/></g>` + line('M134 58H206M126 72H214M124 92H216M127 108H213', INK, 1.200) + line('M138 54Q130 70 130 86', '#fff', 3.500) + p('M134 38H206L190 20H150Z', C.gold) + ring(170, 17, 4, C.gold),
  ],
  works: [
    () => box(126, 126, 88, 48, 2, ASH) + cog(148, 150, 12, GREY) + cog(176, 156, 9, GREY) + cog(196, 142, 7, DULL) + web(128, 128, 0.8),
    () => box(122, 126, 96, 50, 4, C.navy) + box(130, 133, 80, 36, 3, '#2f3f68', slim) + cog(148, 151, 12, C.gold) + cog(172, 157, 8, C.rust) + cog(190, 147, 10.500, C.gold) + box(116, 122, 108, 8, 3, C.gold) + line('M218 150H230M230 144V156', INK, 4) + ring(230, 143, 3, C.rust, slim) + box(114, 172, 112, 7, 2, C.dark),
  ],
};
export const WALLS2 = [['#a9c3c8', '#a98d72'], ['#cfe0cf', '#b99a7a'], ['#dcc3a2', '#a97b55'], ['#93b0bd', '#b58a62'], ['#e6bd9f', '#a8734c'], ['#55659a', '#a39096']];
/** What is drawn first in each room. The rest follow. */
export const ORDER2: Record<number, string[]> = { 5: ['landing', 'rail', 'clock', 'stair'], 6: ['glass', 'lemon', 'beds', 'fountain'], 8: ['chart', 'map', 'scope', 'drawer'], 9: ['chairs', 'longtable', 'piano', 'hearth'], 10: ['gallery', 'lens', 'beacon', 'works'] };
/** The wall of a room. */
export function back2(ch: number, wall: string) {
  let out = `<rect width="340" height="205" fill="${wall}"/>`;
  if (ch === 5) for (let y = 16; y < 172; y += 22) out += `<path d="M0 ${y}H340" stroke="#fff" stroke-width="1.600" opacity=".28"/>`;
  if (ch === 7) for (let y = 12; y < 170; y += 24) for (let x = (y / 24) % 2 ? 24 : 12; x < 336; x += 24) out += `<path d="M${x} ${y}q4 -5 8 0t8 0" fill="none" stroke="#b7936a" stroke-width="1.500" opacity=".5"/>`;
  if (ch === 8) for (let y = 14; y < 170; y += 26) for (let x = 12; x < 336; x += 26) out += `<path d="M${x} ${y}h7m4 0h2" stroke="#fff" stroke-width="2" opacity=".28"/>`;
  if (ch === 9) out += '<rect y="118" width="340" height="54" fill="#b77f5e"/>' + Array.from({ length: 17 }, (_, i) => `<path d="M${i * 21} 118V172" stroke="${INK}" stroke-width="1" opacity=".22"/>`).join('') + `<path d="M0 118H340" stroke="${INK}" stroke-width="2.200"/>` + box(168, 22, 62, 66, 3, '#394b78') + `<circle cx="214" cy="40" r="6" fill="#fff2c4"/><g fill="#fff"><circle cx="180" cy="36" r="1.300"/><circle cx="190" cy="66" r="1.300"/><circle cx="216" cy="70" r="1.300"/></g>` + line('M199 24V86M170 54H228', C.cream, 3) + `<rect x="168" y="22" width="62" height="66" rx="3" fill="none" stroke="${C.dark}" stroke-width="4"/>`;
  if (ch === 10) out += `<path d="M0 112Q90 92 180 108T340 100V172H0Z" fill="#33456f"/><g fill="#fff">${each([[24, 24], [66, 50], [96, 18], [40, 78], [240, 20], [276, 48], [312, 26], [306, 82], [120, 56], [232, 74]], ([x, y]) => `<circle cx="${x}" cy="${y}" r="1.600"/>`)}</g><path d="M56 0V172M284 0V172" stroke="${INK}" stroke-width="6"/><path d="M56 0V172M284 0V172" stroke="${C.cream}" stroke-width="2.400"/>`;
  return out;
}
/** The whole Lamp House: a wide ground floor, two rooms above it, and the tower. Each room comes with its place and its drawing. */
export function outside(done: string[], rooms: [number, number, string][]) {
  const lit = done.includes('beacon'), inside = rooms.map(([x, y, art], i) => `<g clip-path="url(#far${i})"><g transform="translate(${x} ${y})">${art}</g></g><rect x="${x}" y="${y}" width="340" height="205" fill="none" stroke="${INK}" stroke-width="3"/>`).join('');
  return `<defs>${rooms.map(([x, y], i) => `<clipPath id="far${i}"><rect x="${x}" y="${y}" width="340" height="205"/></clipPath>`).join('')}</defs>
    <rect x="-2400" y="700" width="5520" height="800" fill="#6fb0bd"/><path d="M-2400 700H3120" stroke="${INK}" stroke-width="2.500"/><path d="M-90 760h44M-260 800h60M-150 850h38M800 750h50M900 810h60M770 860h40" stroke="#d5eef0" stroke-width="4" stroke-linecap="round"/>
    <path d="M-60 906Q-40 880 0 884H720Q768 878 790 906L860 960V1500H-130V960Z" fill="#9aa88c" ${L}/>
    ${lit ? '<g class="glow"><path d="M360 125L-900 -152V402ZM360 125L1620 -152V402Z" fill="#fff0b3" opacity=".6"/></g>' : ''}
    ${done.includes('hearth') ? '<g class="smoke" fill="#fff" opacity=".7"><circle cx="655" cy="392" r="10"/><circle cx="668" cy="372" r="14"/><circle cx="690" cy="352" r="17"/></g>' : ''}
    ${box(638, 404, 34, 80, 2, '#a8412b')}<path d="M5 900V474L186 416H534L715 474V900Z" fill="#efe3cd" ${L}/><path d="M180 475V38H540V475Z" fill="#efe3cd" ${L}/><path d="M180 300H190V350H180ZM530 300H540V350H530ZM180 400H190V450H180ZM530 400H540V450H530ZM180 200H190V250H180ZM530 200H540V250H530Z" fill="${C.rust}"/>
    <path d="M-10 480L184 416M730 480L536 416" fill="none" stroke="${INK}" stroke-width="20" stroke-linecap="round"/><path d="M-10 480L184 416M730 480L536 416" fill="none" stroke="${C.rust}" stroke-width="14" stroke-linecap="round"/>${inside}
    <path d="M166 42Q200 -34 360 -52Q520 -34 554 42Z" fill="${C.rust}" ${L}/><path d="M262 40Q290 -30 360 -52Q430 -30 458 40" fill="none" stroke="#a8412b" stroke-width="3"/>${ring(360, -60, 9, C.gold)}${box(158, 36, 404, 11, 4, C.gold)}${box(166, 249, 388, 12, 4, C.wood)}`;
}
