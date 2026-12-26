// SVG text turned into small still pictures, made once for each level and thrown away on the way out. `edge` is a pale rim, so that black fur shows on a dark night.
const pics = new Map<string, HTMLCanvasElement>();
export const pic = (key: string) => pics.get(key);
export type Want = { key: string; art: string; box: [number, number, number, number]; width: number; edge?: boolean };
async function make(w: Want, dpr: number) {
  const [x, y, bw, bh] = w.box, pw = Math.max(1, Math.round(w.width * dpr)), ph = Math.max(1, Math.round(w.width * bh / bw * dpr));
  const img = new Image(pw, ph);
  img.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${pw}" height="${ph}" viewBox="${x} ${y} ${bw} ${bh}">${w.art}</svg>`);
  await img.decode().catch(() => new Promise(r => { if (img.complete) r(0); else img.onload = img.onerror = r; }));
  const c = document.createElement('canvas'); c.width = pw; c.height = ph; c.getContext('2d')!.drawImage(img, 0, 0, pw, ph); if (!w.edge) return c;
  // The rim goes round the finished picture. Given the SVG itself, Safari's engine puts a rim round every single part.
  const out = document.createElement('canvas'); out.width = pw; out.height = ph; const g = out.getContext('2d')!; g.shadowColor = '#dfe6ffcc'; g.shadowBlur = 3 * dpr; g.drawImage(c, 0, 0); c.width = c.height = 0; return out;
}
let turn = 0;
/** Makes what is missing and drops what is no longer wanted. False if another request overtook this one. */
export async function stock(wants: Want[], dpr: number): Promise<boolean> {
  const mine = ++turn, names = new Map(wants.map(w => [`${w.key}`, w]));
  const fresh = new Map<string, HTMLCanvasElement>(), list = [...names.values()];
  for (let i = 0; i < list.length; i += 6) {
    const batch = await Promise.all(list.slice(i, i + 6).map(async w => [w.key, await make(w, dpr)] as const));
    if (mine !== turn) { batch.forEach(([, c]) => { c.width = c.height = 0; }); fresh.forEach(c => { c.width = c.height = 0; }); return false; }
    batch.forEach(([k, c]) => fresh.set(k, c));
  }
  clear(); fresh.forEach((c, k) => pics.set(k, c)); return true;
}
export function clear() { pics.forEach(c => { c.width = c.height = 0; }); pics.clear(); }
export const forget = () => { turn++; clear(); };
