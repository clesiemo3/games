// The library, cut open like a doll's house. Every repair has a "before" and an "after" drawing.
import { C, INK, L, book, box, g, line, machine, oval, p, ring, spool, stitched } from './art.ts';
import { cat } from './people.ts';
import { CHAPTERS, LAMP } from './story.ts';
import { THINGS2, WALLS2, ORDER2, back2, outside } from './lamphouse.ts';
const slim = `stroke="${INK}" stroke-width="1.500" stroke-linejoin="round"`;
const web = (x: number, y: number, s = 1, flip = 1) => `<g transform="translate(${x} ${y}) scale(${s * flip} ${s})"><path d="M0 0H30M0 0V30M0 0L22 22M0 12Q8 10 12 0M0 22Q16 20 22 0" fill="none" stroke="#fff" stroke-width="1.200" opacity=".45"/></g>`;
/** The ninety flags: one has a crab on it, as Juno says. */
const crab = (x: number, y: number) => `<path d="M${x - 3.500} ${y}Q${x} ${y - 3.500} ${x + 3.500} ${y}Q${x} ${y + 4} ${x - 3.500} ${y}ZM${x - 4} ${y - 1}l-1.500 -2M${x + 4} ${y - 1}l1.500 -2" fill="#fff6e4" stroke="#fff6e4" stroke-width="1" stroke-linecap="round"/>`;
const sheet = (d: string) => p(d, '#ddd2c4');
/** Where each room sits in the whole picture: its left edge and top. All are 340 by 205. */
export const ROOMS: [number, number][] = [[15, 475], [365, 475], [15, 260], [365, 260], [190, 45], [15, 690], [365, 690], [15, 475], [190, 260], [365, 475], [190, 45]];
export const SIZE = [720, 700];

export type Pair = [before: () => string, after: () => string];
const THINGS: Record<string, Pair> = {
  ...THINGS2,
  // The Front Desk
  window: [
    () => box(34, 26, 92, 84, 4, '#6f7f86') + line('M80 28V108M36 66H124', INK, 3) + p('M26 44L132 34V48L26 58Z', C.dark) + p('M28 76L134 86V99L26 90Z', C.dark) + web(36, 28),
    () => box(34, 26, 92, 84, 4, '#bfe3ea') + `<path d="M36 80H124V108H36Z" fill="#5fa6b4"/><circle cx="104" cy="46" r="9" fill="#ffe08a"/>` + p('M62 82L82 82L78 89H66Z', C.rust, slim) + p('M72 80V62L84 78Z', C.cream, slim) + line('M80 28V108M36 66H124', C.cream, 4) + `<rect x="34" y="26" width="92" height="84" rx="4" fill="none" stroke="${C.dark}" stroke-width="5"/>` + p('M28 20H132V28H28Z', C.gold) + p('M30 28Q40 70 30 112H44Q54 66 50 28ZM130 28Q120 70 130 112H116Q106 66 110 28Z', C.rose) + box(22, 119, 116, 6, 2, C.wood) + g(80, 108, 1, p('M-9 0H9L6 12H-6Z', C.rust) + p('M0 0Q-14 -6 -10 -16Q0 -14 0 0Q12 -4 12 -14Q2 -14 0 0Q-2 -14 2 -22Q8 -12 0 0Z', C.sage)),
  ],
  desk: [
    () => box(180, 163, 22, 9, 1, '#6b4a35', slim) + `<g transform="rotate(5 230 172)">` + box(172, 112, 120, 10, 2, '#9a7f6b') + box(180, 122, 104, 46, 2, '#8a6f5d') + line('M214 122V168M250 122V168', INK, 1.5) + '</g>' + p('M196 108L216 100L222 108L204 115Z', C.paper, slim) + p('M176 176L196 170L200 178L180 183Z', C.paper, slim) + web(180, 124, 0.8),
    () => box(168, 112, 128, 11, 3, C.wood) + box(175, 123, 114, 51, 2, '#a5683c') + box(183, 131, 28, 35, 2, C.wood, slim) + box(218, 131, 28, 35, 2, C.wood, slim) + box(253, 131, 28, 35, 2, C.wood, slim) + g(197, 148, 0.8, spool(C.rust)) + g(232, 148, 0.8, book(C.teal, 12, 22)) + g(267, 148, 0.8, spool(C.gold)) + p('M185 111Q185 101 194 101Q203 101 203 111Z', C.gold, slim) + ring(194, 99, 2, C.gold, slim) + g(262, 107, 1, box(-16, -4, 32, 8, 2, C.navy, slim) + box(-13, -11, 27, 7, 2, C.rust, slim) + box(-14, -17, 24, 6, 2, C.sage, slim)) + box(214, 100, 24, 11, 1, C.cream, slim) + line('M219 105.500H233', INK, 1.3),
  ],
  lamp: [
    () => line('M232 0Q240 14 230 26', INK, 2) + g(230, 28, 1, p('M-16 14L-9 0H9L16 14Z', '#7d8a85'), 24),
    () => `<path d="M212 42L160 172H304L252 42Z" fill="#ffe7a0" opacity=".3" class="glow"/>` + line('M232 0V24', INK, 2.4) + p('M206 44Q208 24 232 24Q256 24 258 44Z', C.teal) + `<ellipse cx="232" cy="44" rx="25" ry="4.500" fill="#fff0b3" ${slim}/>`,
  ],
  rug: [
    () => line('M96 186H130M150 196H200M220 184H250', '#6b4a35', 2) + p('M150 180L168 178L172 186L156 188Z', '#6b4a35', ''),
    () => oval(150, 189, 112, 13, C.rust) + oval(150, 189, 96, 10, C.cream, slim) + oval(150, 189, 78, 7.500, C.teal, slim) + `<ellipse cx="150" cy="189" rx="54" ry="4.500" fill="${C.gold}"/>` + line('M38 189L30 186M38 190L29 192M262 189L270 186M262 190L271 192', C.rust, 2),
  ],
  // Behind the Wallpaper
  door: [
    () => `<path d="M14 172V74Q14 54 38 54Q62 54 62 74V172" fill="none" stroke="#b77c84" stroke-width="2" stroke-dasharray="5 4"/>` + p('M56 72L70 62L68 82L58 92Z', '#efd3cd', slim),
    () => p('M12 172V74Q12 50 38 50Q64 50 64 74V172Z', C.dark) + p('M19 172V76Q19 57 38 57Q57 57 57 76V172Z', '#ffe9b0', slim) + [104, 138].map((y, r) => box(20.5, y, 35, 4, 0, C.dark, slim) + [C.sage, C.rust, C.navy, C.gold, C.plum].map((c, i) => { const h = 14 + ((i * 3 + r * 4) % 7); return box(23 + i * 6, y - h, 5.500, h, 0.500, c, slim); }).join('')).join('') + p('M64 172L82 182V84Q82 66 64 62Z', C.wood) + ring(77, 126, 2.4, C.gold, slim),
  ],
  table: [
    () => sheet('M96 172Q98 130 108 124Q124 104 142 122Q170 112 196 122Q210 132 214 172Q204 164 196 172Q180 163 166 172Q148 163 132 172Q114 163 96 172Z') + web(100, 126, 0.7),
    () => box(106, 146, 98, 6, 2, C.dark, slim) + line('M106 126V174M204 126V174', INK, 8) + line('M106 126V174M204 126V174', C.wood, 4) + box(92, 118, 126, 10, 3, C.wood) + g(100, 66, 0.88, machine(C.teal, C.rust)) + p('M160 118Q176 104 206 114L212 146Q200 138 192 148L186 118Z', C.rose, slim) + g(168, 111, 0.6, spool(C.gold)),
  ],
  pegs: [
    () => '<g transform="translate(0 -8)">' + box(98, 16, 118, 56, 3, '#bda78f') + [0, 1, 2, 3, 4].map(i => line(`M${110 + i * 23} 32v5M${110 + i * 23} 55v5`, INK, 2)).join('') + web(100, 18) + '</g>',
    () => '<g transform="translate(0 -8)">' + box(98, 16, 118, 56, 3, C.paper) + [C.rust, '#e98a45', C.gold, C.sage, C.teal, C.navy, C.plum, C.rose, C.gold, C.rust].map((c, i) => g(110 + (i % 5) * 23, 31 + Math.floor(i / 5) * 25, 0.8, spool(c))).join('') + '</g>',
  ],
  form: [
    () => `<g transform="rotate(-7 272 172)">` + line('M272 118V170M256 174L272 164L288 174', INK, 3) + p('M256 66Q272 74 288 66Q294 80 286 96Q290 110 292 120H252Q254 110 258 96Q250 80 256 66Z', '#c5b3a1') + '</g>' + web(292, 64, 0.8, -1),
    () => line('M272 150V170M256 174L272 164L288 174', INK, 3) + box(268, 54, 8, 16, 1, C.wood, slim) + p('M257 60Q272 72 287 60L300 72L292 82L288 78Q288 94 286 98L312 158Q272 170 232 158L258 98Q256 94 256 78L252 82L244 72Z', C.navy) + p('M257 92H287V99H257Z', C.gold, slim) + `<g fill="${C.cream}"><circle cx="258" cy="122" r="2.500"/><circle cx="276" cy="112" r="2.500"/><circle cx="290" cy="130" r="2.500"/><circle cx="246" cy="146" r="2.500"/><circle cx="270" cy="144" r="2.500"/><circle cx="296" cy="150" r="2.500"/></g>` + ring(272, 54, 5, C.wood, slim),
  ],
  // The Reading Nook
  chair: [
    () => p('M38 170V104Q38 86 58 86H94Q112 86 112 104V170Z', '#8f8378') + p('M30 172V128Q30 118 40 118Q48 118 48 128V148H102V128Q102 118 110 118Q120 118 120 128V172Z', '#a3968a') + p('M62 100L70 96L74 106L66 112Z', C.cream, slim) + line('M84 142Q88 132 84 126Q92 122 90 114', C.gold, 2) + line('M44 172V180', INK, 4),
    () => line('M44 172V181M106 172V181', INK, 5) + p('M38 170V98Q38 78 60 78H92Q112 78 112 98V170Z', C.rust) + p('M28 174V128Q28 116 39 116Q50 116 50 128V146H100V128Q100 116 111 116Q122 116 122 128V174Z', '#e4775c') + box(48, 142, 54, 14, 6, C.rust) + g(75, 124, 1, p('M-18 -14Q0 -10 18 -14Q14 0 18 14Q0 10 -18 14Q-14 0 -18 -14Z', C.gold) + `<path d="M0 -4C4 -9 11 -2 0 6C-11 -2 -4 -9 0 -4Z" fill="${C.cream}"/>`) + line('M57 96V99M75 92V95M93 96V99', '#a8412b', 3),
  ],
  fire: [
    () => box(242, 96, 62, 70, 6, '#756f74') + box(252, 110, 42, 34, 4, '#2d242b') + line('M250 166V176M296 166V176', INK, 5) + p('M264 96V60L286 44V96Z', '#756f74') + web(254, 112, 0.7),
    () => box(262, 0, 22, 98, 0, '#5b4b58') + box(236, 90, 74, 78, 8, C.teal) + line('M246 168V177M300 168V177', INK, 6) + box(230, 84, 86, 10, 4, '#246a66') + box(248, 104, 50, 40, 6, '#2d242b') + `<g class="flame"><path d="M258 142Q252 126 264 120Q264 128 270 126Q266 114 278 108Q276 120 286 124Q294 132 288 142Z" fill="#f08a3c"/><path d="M266 142Q264 132 272 130Q274 134 278 128Q284 136 281 142Z" fill="#ffd866"/></g>` + box(258, 152, 30, 7, 3, C.gold, slim) + g(300, 78, 0.62, p('M-12 -8H10V6Q10 10 6 10H-8Q-12 10 -12 6Z', C.rose) + line('M10 -4Q20 -4 12 6', INK, 2.4)),
  ],
  curtain: [
    () => box(142, 24, 76, 78, 4, '#7f97a5') + line('M180 26V100M144 62H216', INK, 3) + line('M136 18L224 26', C.dark, 4) + p('M150 24Q156 50 146 78L158 70L162 25Z', '#a3968a', slim) + web(214, 28, 0.9, -1),
    () => box(142, 24, 76, 78, 4, '#394b78') + `<circle cx="200" cy="42" r="7" fill="#fff2c4"/><g fill="#fff"><circle cx="156" cy="40" r="1.500"/><circle cx="170" cy="52" r="1.500"/><circle cx="190" cy="68" r="1.500"/><circle cx="162" cy="76" r="1.500"/></g>` + line('M180 26V100M144 62H216', C.cream, 4) + `<rect x="142" y="24" width="76" height="78" rx="4" fill="none" stroke="${C.dark}" stroke-width="4"/>` + p('M136 22Q150 66 134 110H154Q168 62 162 22ZM224 22Q210 66 226 110H206Q192 62 198 22Z', C.sage) + line('M141 74H158M219 74H202', C.gold, 4) + line('M130 20H230', INK, 6) + line('M130 20H230', C.gold, 3),
  ],
  catbed: [
    () => p('M152 176H206L200 192H158Z', '#8a6f5d') + line('M166 178V190M178 178V190M192 178V190', INK, 1.4),
    () => g(180, 183, 0.95, cat()) + p('M140 178Q180 190 222 178L214 196Q180 202 148 196Z', C.plum) + line('M148 187Q180 195 214 187', C.rose, 2),
  ],
  // The Long Stacks
  shelves: [
    () => box(18, 20, 134, 154, 3, '#7a6152') + [0, 1, 2, 3].map(r => box(25, 27 + r * 36, 120, 30, 0, '#4b3933', slim)).join('') + `<g transform="rotate(12 60 57)">${box(30, 52, 116, 5, 0, '#7a6152', slim)}</g>` + g(44, 123, 1, book('#8f8378', 8, 24), 24) + web(26, 28, 1),
    () => box(14, 10, 142, 164, 4, C.wood) + p('M10 12Q85 -10 160 12V17H10Z', C.wood) + [0, 1, 2, 3].map(r => `<rect x="22" y="${20 + r * 38}" width="126" height="32" fill="#53322a"/>` + Array.from({ length: 13 }, (_, i) => { const h = 21 + ((i * 7 + r * 5) % 9), c = [C.rust, C.teal, C.gold, C.navy, C.rose, C.sage, C.plum][(i * 3 + r * 2) % 7]; return `<rect x="${24 + i * 9.500}" y="${52 + r * 38 - h}" width="8" height="${h}" rx="1" fill="${c}" ${slim}/>`; }).join('')).join(''),
  ],
  ladder: [
    () => `<g transform="rotate(64 176 172)">` + line('M168 72V172M186 72V172', '#8a6f5d', 4) + line('M168 92H186M168 132H186M168 152H186', '#8a6f5d', 3) + '</g>',
    () => line('M10 24H190', C.gold, 3.500) + line('M160 24L178 172M182 24L200 172', INK, 6.500) + line('M160 24L178 172M182 24L200 172', C.gold, 3) + [0, 1, 2, 3, 4, 5].map(i => line(`M${162.500 + i * 2.700} ${46 + i * 22}h22`, INK, 5) + line(`M${162.500 + i * 2.700} ${46 + i * 22}h22`, C.wood, 2.4)).join('') + ring(178, 175, 4, INK, '') + ring(200, 175, 4, INK, ''),
  ],
  cards: [
    () => box(214, 104, 56, 68, 2, '#8a6f5d') + [0, 1, 2].map(r => box(219, 109 + r * 20, 21, 16, 1, '#6d5547', slim) + box(244, 109 + r * 20, r === 1 ? 30 : 21, 16, 1, '#6d5547', slim)).join('') + p('M262 128L276 120L280 128L268 134Z', C.paper, slim) + p('M206 178L222 174L224 181L210 184Z', C.paper, slim),
    () => box(212, 94, 62, 80, 3, C.wood) + [0, 1, 2, 3].map(r => [0, 1].map(k => box(217 + k * 27, 99 + r * 18, 25, 15, 1.5, C.dark, slim) + box(223 + k * 27, 102 + r * 18, 13, 5, 0, C.cream, '') + ring(229.500 + k * 27, 110.500 + r * 18, 1.500, C.gold, '')).join('')).join('') + box(234, 78, 18, 16, 2, '#dff0ee', slim) + g(243, 78, 1, p('M0 0Q-12 -4 -10 -16Q0 -12 0 0Q10 -4 12 -16Q0 -14 0 0Z', C.sage, slim) + ring(0, -14, 5, C.rose, slim) + ring(0, -14, 1.600, C.gold, '')),
  ],
  globe: [
    () => line('M308 142V172M294 175H322', INK, 4) + ring(308, 122, 20, '#8c8a86') + p('M296 112Q306 106 312 116Q308 126 300 124Z', '#77746f', '') + web(294, 106, 0.7),
    () => line('M308 144V172M292 175H324', INK, 5) + line('M308 144V172M292 175H324', C.gold, 2) + `<path d="M291 100A26 26 0 0 0 326 140" fill="none" stroke="${C.gold}" stroke-width="4"/>` + ring(308, 120, 21, '#6db4c4') + p('M294 110Q304 100 312 108Q314 118 304 120Q300 130 294 124ZM314 120Q324 118 326 126Q320 136 314 132Z', C.sage, slim) + line('M296 107Q300 102 306 101', '#fff', 2.4),
  ],
  // Opening Day
  bunting: [
    () => line('M30 88Q50 132 104 126', '#8a7a78', 2) + line('M170 -4Q177 22 168 44', '#8a7a78', 2) + p('M66 116L78 121L69 131Z', '#9a8d88', slim),
    () => { const one = (x0: number, y0: number, x1: number, y1: number) => line(`M${x0} ${y0}Q${(x0 + x1) / 2 + 8} ${(y0 + y1) / 2 + 14} ${x1} ${y1}`, INK, 1.8) + Array.from({ length: 8 }, (_, i) => { const t = (i + 0.7) / 8.400, q = 1 - t, mx = (x0 + x1) / 2 + 8, my = (y0 + y1) / 2 + 14, x = q * q * x0 + 2 * q * t * mx + t * t * x1, y = q * q * y0 + 2 * q * t * my + t * t * y1; return p(`M${x - 7} ${y - 1}H${x + 7}L${x} ${y + 14}Z`, [C.rust, C.gold, C.teal, C.rose, C.sage, C.navy][i % 6], slim) + (x1 > 150 && x0 > 200 && i === 3 ? `<g data-secret="crab">${crab(x, y + 4)}<circle cx="${x}" cy="${y + 5}" r="17" fill="#fff" opacity="0"/></g>` : ''); }).join(''); return one(30, 88, 166, -3) + one(310, 88, 174, -3); },
  ],
  tea: [
    () => sheet('M22 186Q24 152 34 148Q66 138 98 148Q108 154 110 186Q98 178 88 186Q76 178 66 186Q52 178 44 186Q32 178 22 186Z'),
    () => line('M34 160V192M98 160V192', INK, 5) + p('M20 150H112L116 174Q104 168 96 175Q86 168 76 175Q66 168 56 175Q46 168 36 175Q28 169 16 174Z', C.cream) + line('M21 162Q66 158 111 162', C.rust, 2) + g(44, 142, 1, p('M-12 8Q-16 -8 0 -9Q16 -8 12 8Z', C.teal) + p('M12 -4L21 -9L17 4Z', C.teal, slim) + line('M-13 -3Q-22 0 -12 5', INK, 2.4) + ring(0, -11, 2.500, C.gold, slim)) + g(84, 140, 1, box(-16, 0, 32, 9, 2, C.rose, slim) + box(-11, -9, 22, 9, 2, C.cream, slim) + ring(0, -12, 3, C.rust, slim)) + p('M60 143H70L68 150H62Z', C.gold, slim),
  ],
  sign: [
    () => line('M252 192L268 128L284 192M260 168H276', INK, 3.500) + `<g transform="rotate(-8 268 146)">${box(232, 132, 72, 32, 3, '#8a6f5d')}</g>` + web(236, 134, 0.7),
    () => '<g transform="translate(12 4)">' + line('M246 192L268 116L290 192M256 172H280', INK, 5) + line('M246 192L268 116L290 192M256 172H280', C.wood, 2) + box(222, 122, 92, 46, 6, C.navy) + `<rect x="226.500" y="126.500" width="83" height="37" rx="3" fill="none" stroke="${C.gold}" stroke-width="1.500"/><text x="268" y="142" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="13" fill="${C.cream}">Thimble</text><text x="268" y="157" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="13" fill="${C.cream}">&amp; Tome</text></g>`,
  ],
  sampler: [
    () => box(124, 62, 92, 92, 3, '#8a7a5a') + box(131, 69, 78, 78, 0, '#e8dcc6', slim) + [[0, 0], [2, 0], [1, 1], [0, 2], [2, 1], [1, 2]].map(([x, y]) => box(137 + x * 23, 75 + y * 23, 20, 20, 0, '#5b4b58', slim)).join(''),
    () => `<circle cx="170" cy="108" r="74" fill="#fff0b3" opacity=".35" class="glow"/>` + box(118, 56, 104, 104, 4, C.gold) + box(126, 64, 88, 88, 0, C.cream, slim) + `<rect x="130" y="68" width="80" height="80" fill="none" stroke="${C.teal}" stroke-width="2.500" stroke-dasharray="3 2.500"/>` + [C.rose, C.sky, C.sage, C.gold, C.cream, C.plum, C.teal, C.rose, C.sky].map((c, i) => { const x = 136 + (i % 3) * 23, y = 74 + Math.floor(i / 3) * 23; return `<rect x="${x}" y="${y}" width="22" height="22" fill="${c}" ${slim}/>` + stitched(i === 4 ? ['r.r', 'rrr', '.r.'] : i % 2 ? ['.r.', 'rrr', '.r.'] : ['r.r', '.r.', 'r.r'], { r: i === 4 ? C.rust : i % 2 ? C.cream : C.navy }, x + 11.500, y + 11.500, i === 4 ? 5.500 : 4); }).join(''),
  ],
};
const WALLS = [['#a9c3b2', '#c39a6d'], ['#e8c0ba', '#bd8f66'], ['#d8b98a', '#a97b55'], ['#9db3c4', '#b58a62'], ['#e9d3a2', '#c39a6d'], ...WALLS2];
function pattern(ch: number) {
  let out = '';
  for (let y = 14; y < 160; y += 26) for (let x = ch === 3 ? 170 : 12; x < 336; x += 26) out += ch === 0 ? `<path d="M${x} ${y}v14" stroke="#fff" stroke-width="3" opacity=".22"/>` : ch === 1 ? `<path d="M${x} ${y}l5 5m0 -5l-5 5" stroke="#c8747f" stroke-width="1.600" opacity=".5"/>` : ch === 2 ? `<circle cx="${x}" cy="${y}" r="2.400" fill="#fff" opacity=".35"/>` : ch === 3 ? `<path d="M${x - 5} ${y}h10v13h-10z" fill="none" stroke="#fff" stroke-width="1.400" opacity=".3"/>` : '';
  return out;
}
/** One room, in its own 340 by 205 space. */
export function room(ch: number, done: string[], fresh = '') {
  const [wall, floor] = WALLS[ch], tasks = CHAPTERS[ch].tasks, left = tasks.filter(t => !done.includes(t.id)).length;
  const order = ch === 0 ? ['window', 'rug', 'lamp', 'desk'] : ch === 2 ? ['curtain', 'fire', 'chair', 'catbed'] : ch === 4 ? ['sampler', 'bunting', 'tea', 'sign'] : ORDER2[ch] ?? tasks.map(t => t.id);
  const things = order.map(id => { const on = done.includes(id); return `<g class="thing${id === fresh ? ' fresh' : ''}" data-id="${id}">${THINGS[id][on ? 1 : 0]()}</g>`; }).join('');
  const back = ch === 4 ? '' : ch >= LAMP ? back2(ch, wall) : `<rect width="340" height="205" fill="${wall}"/>${pattern(ch)}`;
  const boards = `<rect x="${ch === 4 ? -175 : 0}" y="172" width="${ch === 4 ? 690 : 340}" height="33" fill="${floor}"/><path d="M${ch === 4 ? -175 : 0} 172H${ch === 4 ? 515 : 340}" stroke="${INK}" stroke-width="3"/><path d="M0 183H120M150 183H340M40 194H230M260 194H340" stroke="${INK}" stroke-width="1" opacity=".25"/>`;
  const sleepy = ch === 0 && done.length > 0 && !done.includes('catbed') ? g(318, 176, 0.72, cat()) : '';
  return back + boards + things + sleepy + (left ? `<rect x="${ch === 4 ? -175 : 0}" width="${ch === 4 ? 690 : 340}" height="205" fill="#3b2b40" opacity="${(left * 0.055).toFixed(3)}"/>` : '');
}
/** One of the two buildings: 0 is the library, 1 the Lamp House. `now` is the chapter being worked on; later rooms stay in the dark. */
export function house(done: string[], now: number, fresh = '', which = 0) {
  if (which) return outside(done, ROOMS.slice(LAMP).map(([x, y], i) => [x, y, room(i + LAMP, done, fresh) + (i + LAMP > now ? '<rect width="340" height="205" fill="#33253a" opacity=".22"/>' : '')]));
  const rooms = ROOMS.slice(0, LAMP).map(([x, y], ch) => {
    const inside = `<g transform="translate(${x} ${y})">${room(ch, done, fresh)}${ch > now ? `<rect x="${ch === 4 ? -175 : 0}" y="-20" width="${ch === 4 ? 690 : 340}" height="225" fill="#33253a" opacity=".22"/>` : ''}</g>`;
    return ch === 4 ? `<g clip-path="url(#attic)"><rect width="720" height="260" fill="${WALLS[4][0]}"/><path d="M360 30L180 260M360 30L540 260M360 30V260" stroke="#b98d55" stroke-width="5" opacity=".35"/>${inside}</g>` : `<g clip-path="url(#room${ch})">${inside}</g><rect x="${x}" y="${y}" width="340" height="205" fill="none" stroke="${INK}" stroke-width="3"/>`;
  }).join('');
  const smoke = done.includes('fire') ? `<g class="smoke" fill="#fff" opacity=".7"><circle cx="585" cy="42" r="10"/><circle cx="598" cy="24" r="14"/><circle cx="620" cy="8" r="17"/></g>` : '';
  return `<defs><clipPath id="attic"><path d="M30 250L360 34L690 250Z"/></clipPath>${ROOMS.slice(0, 4).map(([x, y], i) => `<clipPath id="room${i}"><rect x="${x}" y="${y}" width="340" height="205"/></clipPath>`).join('')}</defs>
    <rect x="-2400" y="680" width="5520" height="500" fill="#8fb07e"/><path d="M-2400 680H3120" stroke="${INK}" stroke-width="3"/>${smoke}
    ${box(568, 60, 34, 100, 2, '#a8412b')}<rect x="5" y="245" width="710" height="440" rx="4" fill="#8f5b3c" ${L}/><path d="M-12 262L360 14L732 262Z" fill="#8f5b3c"/>${rooms}
    <path d="M30 250L360 34L690 250" fill="none" stroke="${INK}" stroke-width="3"/><path d="M-12 262L360 14L732 262" fill="none" stroke="${INK}" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/><path d="M-12 262L360 14L732 262" fill="none" stroke="${C.teal}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><path d="M-12 262L360 14L732 262" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="9 8" opacity=".7"/>`;
}
export const view = (ch: number) => `${ROOMS[ch][0] - 4} ${ROOMS[ch][1] - 4} 348 213`;
