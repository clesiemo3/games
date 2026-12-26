// Cat and dog coats for drawing a new friend. The games' cat() and dog() take only their own coats,
// so a new one is made by recolouring what they draw. The colours here are the ones in catnap-quilt/src/art.ts (a test checks).
export type Coat = { base: number; fur?: string; marks?: string; eye?: string; white?: string; collar?: string };
export const PATTERNS = [
  { label: "Midna's brown tabby", fur: '#ab8f6c', marks: ['#4d3b2d'], white: '#f7ead4', eye: '#d79a35' },
  { label: "Lene's calico", fur: '#fdf8ef', marks: ['#2f2b30', '#cf7f3d'], eye: '#b9cf78' },
  { label: "Toby's orange and white", fur: '#cf7a35', marks: ['#a9571f', '#b8652a', '#d98f52'], white: '#fdf8ef', eye: '#4a3423' },
  { label: "Cassian's long black fluff", fur: '#383034', marks: ['#66504a', '#cdac8b'], eye: '#d5d96a' },
  { label: "Chego's tabby with a blaze", fur: '#b8925f', marks: ['#5a4229'], white: '#fdf8ef', eye: '#b8c46a' },
  { label: "Triscuit's tabby with a white chest", fur: '#8f8878', marks: ['#48443f'], white: '#fdf8ef', eye: '#a9d0a0' },
  { label: 'Plain tabby', fur: '#a9adb8', marks: ['#737786'], eye: '#fff3dc' },
  { label: 'White with a patch', fur: '#fbf6ee', marks: ['#4a4854'], eye: '#fff3dc' },
  { label: 'One colour all over', fur: '#737b90', marks: [], eye: '#fff3dc' },
  { label: 'Striped, pale', fur: '#f6cf94', marks: ['#d9a45c'], eye: '#fff3dc' },
];
export const DOG_PATTERNS = [
  { label: 'Terrier, like Winston', fur: '#35323b', collar: '#c8443f' },
  { label: 'Lab, like Umbreon', fur: '#35323b', collar: '#e0a92e' },
  { label: 'Lab with tongue out, like Buster', fur: '#35323b', collar: '#3f86c8' },
];
export const HEX = /^#[0-9a-f]{6}$/i;
const mix = (a: string, b: string, t: number) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
export const dark = (c: string) => [0.3, 0.59, 0.11].reduce((n, w, i) => n + w * parseInt(c.slice(1 + i * 2, 3 + i * 2), 16), 0) < 110;
/** Swaps colours all at once, so a new colour is never swapped a second time. */
const swap = (svg: string, map: Record<string, string>) => svg.replace(/#[0-9a-f]{6}\b/gi, c => map[c.toLowerCase()] ?? c);

export function recolourCat(svg: string, coat: Coat) {
  const p = PATTERNS[coat.base] ?? PATTERNS[0], map: Record<string, string> = {};
  if (coat.white && 'white' in p) map[p.white!] = coat.white;
  if (coat.marks) p.marks.forEach(m => { map[m] = coat.marks!; });
  if (coat.fur) map[p.fur] = coat.fur;
  let out = swap(svg, map);
  if (coat.eye) out = out.replace(/(r="4\.600" fill=")#[0-9a-f]{6}/gi, `$1${coat.eye}`);
  // Sleeping eyes must show on the new fur.
  if (coat.fur) out = out.replace(/stroke="#[0-9a-f]{6}" stroke-width="2\.800" fill="none"/i, `stroke="${dark(coat.fur) ? '#fff3dc' : '#2b2a33'}" stroke-width="2.800" fill="none"`);
  return out;
}
export function recolourDog(svg: string, coat: Coat) {
  const p = DOG_PATTERNS[coat.base] ?? DOG_PATTERNS[0], map: Record<string, string> = {};
  if (coat.fur) {
    const f = coat.fur;
    Object.assign(map, { '#35323b': f, '#29262f': mix(f, '#000000', 0.22), '#4a4651': mix(f, '#ffffff', 0.12), '#59545f': mix(f, '#ffffff', 0.18), '#6d5a62': mix(f, '#f0a9b6', 0.35) });
    if (!dark(f)) Object.assign(map, { '#f4e3c0': '#2b2a33', '#69646f': '#2b2a33' }); // light eyes would vanish on light fur
  }
  if (coat.collar) map[p.collar] = coat.collar;
  return swap(svg, map);
}
