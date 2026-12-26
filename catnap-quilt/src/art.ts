// All drawings, as SVG text.
export const FABRIC = ['#e88f9c', '#8cc3e8', '#f3cf6b', '#94bd80', '#b9a0dc', '#f3aa78', '#58aaa2', '#b98268', '#f1e6cf', '#6f88bb'];
const INK = '#2b2a33';
/** The solved example in How to play. */
export const DEMO = { region: [0, 0, 1, 1, 0, 2, 2, 1, 2, 2, 3, 3, 2, 2, 3, 3], nap: [1, 7, 8, 14] };

/** Each patch has its own weave as well as its own colour, so colour is never the only clue. */
export function weaves() {
  const w = 'stroke="#fff" stroke-opacity=".42" fill="none"', d = 'fill="#fff" fill-opacity=".45"';
  const marks = [
    `<circle cx="12" cy="12" r="4.5" ${d}/><circle cx="37" cy="37" r="4.5" ${d}/>`,
    `<path d="M0 12H50M0 37H50" stroke-width="5" ${w}/>`,
    `<path d="M0 0H25V25H0ZM25 25H50V50H25Z" fill="#fff" fill-opacity=".26"/>`,
    `<path d="M25 9V41M9 25H41" stroke-width="4" ${w}/>`,
    `<path d="M0 50L50 0M-10 10L10-10M40 60L60 40" stroke-width="5" ${w}/>`,
    `<path d="M0 18L12.5 8L25 18L37.5 8L50 18M0 43L12.5 33L25 43L37.5 33L50 43" stroke-width="4" ${w}/>`,
    `<path d="M12 0V50M37 0V50" stroke-width="5" ${w}/>`,
    `<path d="M25 8L42 25L25 42L8 25Z" stroke-width="4" ${w}/>`,
    `<circle cx="25" cy="25" r="12" stroke="#b98268" stroke-opacity=".45" stroke-width="3.5" fill="none"/>`,
    `<path d="M0 0L50 50M50 0L0 50" stroke-width="3.5" ${w}/>`,
  ];
  // The last one is the trail's blanket: thick grey wool, unlike any patch.
  marks.push('<path d="M0 12Q12 2 25 12T50 12M0 37Q12 27 25 37T50 37" stroke="#fff" stroke-opacity=".22" stroke-width="7" fill="none"/>');
  return marks.map((m, i) => `<pattern id="w${i}" width="50" height="50" patternUnits="userSpaceOnUse"><rect width="50" height="50" fill="${FABRIC[i] ?? '#5d5670'}"/>${m}</pattern>`).join('');
}

type Coat = { name?: string; fur: string; tip: string; face?: string; ink?: string; eye?: string; back?: string; mask?: string; fluffy?: boolean; licky?: boolean };
const stripes = (c: string) => `<path d="M50 17Q47 27 51 34M65 21Q59 30 61 38M78 33Q69 38 69 46" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
const brow = (c: string) => `<path d="M32 40V46M37 39V47M42 40V46" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`;

/** The first six are real cats, drawn from their photos. Every quilt has at least six patches, so they are always in it. */
const COATS: Coat[] = [
  { name: 'Midna', fur: '#ab8f6c', tip: '#4d3b2d', eye: '#d79a35', licky: true, // brown tabby, tongue often out
    back: stripes('#4d3b2d') + '<path d="M85 47Q77 50 76 57M58 40Q57 47 61 52" stroke="#4d3b2d" stroke-width="4.500" fill="none" stroke-linecap="round"/>',
    mask: '<path d="M26 66Q31 60 37 61Q43 60 48 66Q43 71 37 71Q31 71 26 66Z" fill="#f7ead4"/><path d="M29 41L31 47M35 39L35.500 46M40 39L39.500 46M46 41L44 47M18 55L23 53M56 55L51 53M18 61L23 60M56 61L51 60" stroke="#4d3b2d" stroke-width="2.600" stroke-linecap="round"/>' },
  { name: 'Lene', fur: '#fdf8ef', tip: '#2f2b30', ink: '#fff3dc', eye: '#b9cf78', // calico, black mask and white blaze
    back: '<path d="M54 15Q74 15 84 34L70 45Q60 34 54 15Z" fill="#2f2b30"/><path d="M71 20Q79 25 84 34L65 47Q60 42 60 36Z" fill="#cf7f3d"/><path d="M84 34Q90 46 88 60L72 62Q64 56 65 47Z" fill="#2f2b30"/><path d="M88 50Q89 57 87 64L70 62L70 56Z" fill="#cf7f3d"/>',
    mask: '<path d="M17 31L29 38L36 36L34 50L33 60L20 63Q17 58 17 51Z" fill="#2f2b30"/><path d="M57 31L45 38L41 37L42 50L42 60L54 61Q57 56 57 51Z" fill="#2f2b30"/><path d="M57 31L45 38L42 37L43 43L57 45Z" fill="#cf7f3d"/><path d="M33 40L37 40L37 61L35 69Q24 68 20 61L33 60Z" fill="#cf7f3d"/>' },
  { name: 'Toby', fur: '#cf7a35', tip: '#b8652a', eye: '#4a3423', // orange and white, orange moustache
    back: '<path d="M53 47Q64 41 70 50Q75 61 68 73Q58 77 50 74Z" fill="#fdf8ef"/><path d="M66 20Q75 25 80 34M60 28Q69 31 74 39" stroke="#a9571f" stroke-width="4" fill="none" stroke-linecap="round"/>',
    mask: '<path d="M37 41L41 54L56 58Q54 70 37 70Q20 70 18 58L33 54Z" fill="#fdf8ef"/><path d="M30 41L31 46M44 41L43 46" stroke="#a9571f" stroke-width="2.600" stroke-linecap="round"/><ellipse cx="31" cy="66" rx="4.200" ry="3" fill="#d98f52"/><ellipse cx="43" cy="66" rx="4.200" ry="3" fill="#d98f52"/>' },
  { name: 'Cassian', fur: '#383034', tip: '#383034', ink: '#dfe08a', eye: '#d5d96a', fluffy: true, // long black fur, tan tuft
    back: '<path d="M52 20L55 29M64 22L65 31M75 30L73 39M83 42L78 49M80 55L74 59" stroke="#66504a" stroke-width="3" stroke-linecap="round"/><path d="M62 47L66 42L68 47L73 46L70 52L72 57L65 55L61 58L62 52Z" fill="#cdac8b"/>',
    mask: '<path d="M20 35L22 45L27 40ZM54 35L52 45L47 40Z" fill="#66504a"/>' },
  { name: 'Chego', fur: '#b8925f', tip: '#5a4229', eye: '#b8c46a', licky: true, // warm tabby, wide white blaze, tongue often out
    back: stripes('#5a4229') + '<path d="M61 52Q71 58 73 66Q62 74 52 72Q50 60 61 52Z" fill="#fdf8ef"/>',
    mask: '<path d="M37 38Q42 48 43 55L53 63Q48 71 37 71Q26 71 21 63L31 55Q32 48 37 38Z" fill="#fdf8ef"/><path d="M28 41L29 47M46 41L45 47M18 54L23 52M56 54L51 52" stroke="#5a4229" stroke-width="2.800" stroke-linecap="round"/>' },
  { name: 'Triscuit', fur: '#8f8878', tip: '#48443f', eye: '#a9d0a0', // cool tabby, bold cheek stripes, big white chest
    back: '<path d="M47 16Q45 25 48 33M58 16Q55 26 58 35M69 21Q64 29 65 38M79 31Q71 35 70 43M86 44Q78 45 75 51" stroke="#48443f" stroke-width="4.500" fill="none" stroke-linecap="round"/><path d="M58 43Q72 50 73 64Q62 75 50 73L55 60Z" fill="#fdf8ef"/>',
    mask: '<path d="M39 37Q46 46 42 56L55 60Q52 71 37 71Q24 71 20 64L33 58Q34 46 39 37Z" fill="#fdf8ef"/><path d="M27 41L29 47M33 39L33 44M17.500 52L25 50M18 60L25 62" stroke="#48443f" stroke-width="3" stroke-linecap="round"/>' },
  { fur: '#a9adb8', tip: '#737786', back: stripes('#737786'), mask: brow('#737786') },
  { fur: '#fbf6ee', tip: '#4a4854', back: '<path d="M58 15Q82 20 86 43Q70 49 60 36Q54 25 58 15Z" fill="#4a4854"/>', mask: '<path d="M46 39L57 32L55 52Q46 51 46 39Z" fill="#4a4854"/>' },
  { fur: '#737b90', tip: '#737b90', ink: '#fff3dc' },
  { fur: '#f6cf94', tip: '#d9a45c', back: stripes('#d9a45c'), mask: brow('#d9a45c') },
];
export const NAMED = COATS.flatMap(c => c.name ?? []);
export const catName = (which: number) => COATS[which % COATS.length].name;

const TONGUE = '<path d="M34 67.500H41V70.500Q41 75 37.500 75Q34 75 34 70.500Z" fill="#f08a9b" stroke="#2b2a33" stroke-width="1.600"/>';
export const licky = (which: number) => !!COATS[which % COATS.length].licky;
/** Whether a cat found on a quilt sleeps with its tongue out: about one in four, and two in three for the ones known for it.
 *  Decided by the quilt's code and the square, so it stays the same when the quilt is opened again. */
export function tongueOut(which: number, code: string, cell: number) {
  let n = 7;
  for (const c of `${code} ${cell}`) n = Math.imul(n ^ c.charCodeAt(0), 0x5bd1e995) ^ (n >>> 13);
  return ((n ^ (n >>> 15)) >>> 0) % 12 < (licky(which) ? 8 : 3);
}
/** A cat curled up asleep, seen from above, in a 100 x 100 box. */
export function cat(which: number, awake = false, tongue = false) {
  const { fur, tip, face = fur, ink = INK, eye = '#fff3dc', back = '', mask = '', fluffy } = COATS[which % COATS.length];
  const line = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
  const body = fluffy ? 'M50 12L56 15L63 13L67 18L75 19L77 26L84 29L84 36L90 41L88 48L92 55L87 61L88 69L81 73L77 81L69 82L61 88L52 86L43 89L36 84L27 83L23 76L15 71L15 63L10 56L13 48L11 40L17 35L18 27L26 24L30 17L38 17L43 12Z'
    : 'M51 14C76 13 90 31 89 54C88 77 73 87 50 87C27 87 13 75 13 53C13 31 28 15 51 14Z';
  const tail = fluffy ? 'M89 58L92 66L87 70L87 78L79 79L76 86L67 85L60 91L52 87L43 90L36 86L29 85L31 79L28 74L36 73L43 70L51 74L60 72L68 69L75 60'
    : 'M87 60C87 80 65 91 40 84C32 82 31 73 40 73C56 77 68 73 74 60';
  const head = fluffy ? 'M17 49L15 28L29 37Q37 34 45 37L59 28L57 49L61 55L57 58L58 64L50 67L45 72L37 71L29 72L24 67L16 64L17 58L13 55Z'
    : 'M17 51L16 30L29 38Q37 35 45 38L58 30L57 51Q58 70 37 71Q16 70 17 51Z';
  const open = (x: number) => `<circle cx="${x}" cy="56" r="4.600" fill="${eye}" stroke="${INK}" stroke-width="1.500"/><circle cx="${x}" cy="56" r="2.200" fill="#1d1a20"/>`;
  const eyes = awake ? open(28) + open(46) : `<path d="M23 56Q28 61 32 56M42 56Q46 61 51 56" stroke="${ink}" stroke-width="2.800" fill="none" stroke-linecap="round"/>`;
  return `<g class="cat"><ellipse cx="52" cy="87" rx="36" ry="5" fill="#000" opacity=".16"/>
    <path d="${body}" fill="${fur}"/>${back}<path d="${body}" fill="none" ${line}/>
    <path d="${tail}" fill="${fur}" ${line}/>${tip === fur ? '' : `<path d="M50 85.500C43 85.500 35 83.500 34 79C34 74.500 40 74 45 75L50 76Z" fill="${tip}"/>`}
    <path d="${head}" fill="${face}"/>${mask}<path d="${head}" fill="none" ${line}/>
    ${eyes}<path d="M34 61.500H40L37 65Z" fill="#dd7280"/>
    <path d="M22 63H27M47 63H52" stroke="#e98f98" stroke-width="3.500" opacity=".55" stroke-linecap="round"/>${tongue ? TONGUE : ''}</g>`;
}
/** The villains. Real dogs too: a Scottish terrier and two black labs, told apart by their collars. */
export const DOGS = ['Winston', 'Umbreon', 'Buster'];
export function dog(who: number, asleep = false) {
  const line = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`, collar = ['#c8443f', '#e0a92e', '#3f86c8'][who];
  const eye = (x: number, y: number) => asleep ? `<path d="M${x - 5} ${y}Q${x} ${y + 5} ${x + 5} ${y}" stroke="#f4e3c0" stroke-width="2.800" fill="none" stroke-linecap="round"/>`
    : `<circle cx="${x}" cy="${y}" r="5" fill="#f4e3c0"/><circle cx="${x + 1}" cy="${y + 1}" r="2.600" fill="#1d1a20"/>`;
  const frown = (y: number, c: string, w: number) => asleep ? '' : `<path d="M31 ${y}L44 ${y + 5}M69 ${y}L56 ${y + 5}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  const base = `<ellipse cx="50" cy="92" rx="34" ry="4.500" fill="#000" opacity=".18"/><path d="M24 91Q22 66 36 62H64Q78 66 76 91Z" fill="#35323b" ${line}/><path d="M31 70Q50 79 69 70L68 77Q50 86 32 77Z" fill="${collar}" ${line}/><circle cx="50" cy="83" r="4.500" fill="#f6e3a1" stroke="${INK}" stroke-width="2"/>`;
  if (!who) return `<g class="dog">${base}
    <path d="M27 34L25 7L42 23H58L75 7L73 34Q78 48 73 58L70 79L62 73L57 84L50 76L43 84L38 73L30 79L27 58Q22 48 27 34Z" fill="#35323b" ${line}/>
    <path d="M31 25L30 16L37 24ZM69 25L70 16L63 24Z" fill="#6d5a62"/>
    ${eye(39, 42)}${eye(61, 42)}<path d="M28 32L33 36L31 39L40 38L46 41L43 32L34 28ZM72 32L67 36L69 39L60 38L54 41L57 32L66 28Z" fill="#59545f"/>
    <path d="M42 52L31 72L39 67L43 78L50 70L57 78L61 67L69 72L58 52Z" fill="#59545f"/><ellipse cx="50" cy="52" rx="7.500" ry="5.500" fill="#16141a"/></g>`;
  return `<g class="dog">${base}
    <path d="M30 24Q50 8 70 24Q77 38 70 54Q66 74 50 75Q34 74 30 54Q23 38 30 24Z" fill="#35323b" ${line}/>
    <path d="M32 21Q17 19 14 34Q13 49 21 55Q30 47 32 21ZM68 21Q83 19 86 34Q87 49 79 55Q70 47 68 21Z" fill="#29262f" ${line}/>
    ${eye(40, 40)}${eye(60, 40)}${frown(29, '#69646f', 3.5)}
    <path d="M37 57Q38 47 50 47Q62 47 63 57Q62 69 50 69Q38 69 37 57Z" fill="#4a4651"/><ellipse cx="50" cy="52" rx="7.500" ry="5" fill="#16141a"/>
    <path d="M50 57V61M41 61Q46 66 50 61Q54 66 59 61" stroke="#16141a" stroke-width="2.600" fill="none" stroke-linecap="round"/>
    ${who === 2 && !asleep ? '<path d="M52 64H58V68Q58 73 55 73Q52 73 52 68Z" fill="#f08a9b" stroke="#16141a" stroke-width="1.500"/>' : ''}</g>`;
}
export const dogPicture = (who: number, asleep = false) => `<svg viewBox="6 2 88 96" aria-hidden="true">${dog(who, asleep)}</svg>`;
export const catPicture = (which: number, awake = false, tongue = false) => `<svg viewBox="8 8 86 86" aria-hidden="true">${cat(which, awake, tongue)}</svg>`;

/** A fish treat, or just its bones once it is gone. */
export const treat = (eaten: boolean) => `<svg viewBox="0 0 40 24" aria-hidden="true">${eaten
  ? '<path d="M9 12H29M14 7V17M19 6V18M24 7V17M9 12L3 6M9 12L3 18" stroke="#7fa099" stroke-width="2.400" stroke-linecap="round" fill="none"/><circle cx="32" cy="12" r="4" fill="none" stroke="#7fa099" stroke-width="2.400"/>'
  : '<path d="M11 12L2 4V20ZM9 12Q20 0 32 5Q38 8 38 12Q38 16 32 19Q20 24 9 12Z" fill="#f3aa78"/><path d="M27 6Q23 12 27 18" stroke="#c46b3a" stroke-width="2" fill="none"/><circle cx="32" cy="10" r="1.800" fill="#2b2a33"/>'}</svg>`;

/** The quilt itself: fabric, seams and dashed stitching. Cats and crosses go in the layer above. */
export function quilt(n: number, region: number[], names: string[]) {
  let cloth = '', thin = '', seam = '', stitch = '';
  const at = (r: number, c: number) => (r < 0 || c < 0 || r >= n || c >= n ? -1 : region[r * n + c]);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const x = c * 100, y = r * 100, g = at(r, c);
    cloth += `<rect x="${x}" y="${y}" width="101" height="101" fill="url(#w${g})"/>`;
    const top = at(r - 1, c) !== g, left = at(r, c - 1) !== g, bottom = at(r + 1, c) !== g, right = at(r, c + 1) !== g;
    if (r) top ? (seam += `M${x} ${y}h100`) : (thin += `M${x} ${y}h100`);
    if (c) left ? (seam += `M${x} ${y}v100`) : (thin += `M${x} ${y}v100`);
    const a = x + (left ? 9 : 0), b = x + 100 - (right ? 9 : 0), t = y + (top ? 9 : 0), u = y + 100 - (bottom ? 9 : 0);
    if (top) stitch += `M${a} ${y + 9}H${b}`;
    if (bottom) stitch += `M${a} ${y + 91}H${b}`;
    if (left) stitch += `M${x + 9} ${t}V${u}`;
    if (right) stitch += `M${x + 91} ${t}V${u}`;
  }
  const size = n * 100;
  return `<svg class="quilt" viewBox="0 0 ${size} ${size}" aria-hidden="true"><defs>${weaves()}
    <pattern id="warn" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="24" fill="${INK}" opacity=".5"/></pattern></defs>
    ${cloth}<path d="${thin}" stroke="${INK}" stroke-opacity=".28" stroke-width="2.500"/>
    <path d="${stitch}" stroke="#fffaf0" stroke-width="3" stroke-dasharray="9 7" stroke-linecap="round" fill="none" opacity=".9"/>
    <path d="${seam}" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>
    <g id="glow"></g>${region.map((_, i) => `<g class="spot" transform="translate(${(i % n) * 100} ${Math.floor(i / n) * 100})"></g>`).join('')}</svg>
    <div class="cells" style="--n:${n}" role="group" aria-label="Quilt, ${n} by ${n}">${region.map((g, i) => `<button data-i="${i}" tabindex="${i ? -1 : 0}" data-where="Row ${Math.floor(i / n) + 1}, column ${(i % n) + 1}, ${names[g]}"></button>`).join('')}</div>`;
}
