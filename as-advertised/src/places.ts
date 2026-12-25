// How each place looks: light, colours, and the painted road and ground.
import * as T from 'three';
import type { PlaceId } from './data.ts';
import { rng } from './rng.ts';
export type Look = { sky: number; sun: number; sunPower: number; fill: number; ground: number; fillPower: number; edge: number; fogNear: number; fogFar: number };
export const LOOKS: Record<PlaceId, Look> = {
  room: { sky: 0xffd9b8, sun: 0xfff1d6, sunPower: 2.1, fill: 0xffffff, ground: 0xd9a07a, fillPower: 1.9, edge: 0xfff1d6, fogNear: 34, fogFar: 68 },
  kitchen: { sky: 0xbdeee4, sun: 0xffffff, sunPower: 2.1, fill: 0xffffff, ground: 0xe8d9a0, fillPower: 1.9, edge: 0xe03e58, fogNear: 34, fogFar: 68 },
  garden: { sky: 0xaadcf7, sun: 0xfff3c4, sunPower: 2.4, fill: 0xeaf7ff, ground: 0x7fae5a, fillPower: 1.8, edge: 0xa8703f, fogNear: 34, fogFar: 68 },
  attic: { sky: 0x39306b, sun: 0xffecd2, sunPower: 1.9, fill: 0xd6ccff, ground: 0x9a6a8a, fillPower: 2, edge: 0xc99a5c, fogNear: 32, fogFar: 66 },
};
type Pen = CanvasRenderingContext2D;
/** Painted with more dots than its size says, or it looks blurry on the ground: twice as many on phones, which have little memory, four times on big screens. */
const paper = (w: number, h: number, paint: (g: Pen) => void) => {
  const k = innerWidth > 700 ? 4 : 2, c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = w * k; c.height = h * k; g.scale(k, k); paint(g);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
};
const fill = (g: Pen, c: string, x: number, y: number, w: number, h: number) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
/** The road picture covers 10 by 20 units and repeats lengthways. */
export const roadPicture: Record<PlaceId, () => T.CanvasTexture> = {
  room: () => paper(256, 512, g => { // a woven rug
    fill(g, '#7f93d6', 0, 0, 256, 512);
    for (let y = 0; y < 512; y += 4) fill(g, y % 8 ? 'rgba(255,255,255,.07)' : 'rgba(30,30,90,.06)', 0, y, 256, 2);
    fill(g, '#fff1d6', 12, 0, 9, 512); fill(g, '#fff1d6', 235, 0, 9, 512); fill(g, '#5a6dba', 24, 0, 4, 512); fill(g, '#5a6dba', 228, 0, 4, 512);
    g.lineWidth = 9; g.strokeStyle = '#a9b8ec'; g.lineJoin = 'round';
    for (const y of [64, 320]) { g.beginPath(); for (let i = 0; i <= 8; i++) g.lineTo(36 + i * 23, y + (i % 2) * 26); g.stroke(); }
    for (const y of [205, 461]) for (let i = 0; i < 5; i++) { g.save(); g.translate(48 + i * 40, y); g.rotate(Math.PI / 4); fill(g, i % 2 ? '#a9b8ec' : '#6a7dc8', -9, -9, 18, 18); g.restore(); }
  }),
  kitchen: () => paper(256, 512, g => { // a gingham cloth
    fill(g, '#fdf6ea', 0, 0, 256, 512);
    for (let i = 0; i < 8; i += 2) fill(g, 'rgba(70,170,165,.42)', i * 32, 0, 32, 512);
    for (let i = 0; i < 16; i += 2) fill(g, 'rgba(70,170,165,.42)', 0, i * 32, 256, 32);
    for (let x = 0; x < 256; x += 4) fill(g, 'rgba(255,255,255,.12)', x, 0, 2, 512);
  }),
  garden: () => paper(256, 512, g => { // stepping stones in sand
    const r = rng(5); fill(g, '#dcc08e', 0, 0, 256, 512);
    for (let i = 0; i < 420; i++) fill(g, r() < 0.5 ? 'rgba(255,245,214,.5)' : 'rgba(150,110,60,.22)', r() * 256, r() * 512, 3, 3);
    [[70, 50], [186, 96], [82, 178], [190, 226], [64, 306], [178, 356], [80, 436], [196, 478]].forEach(([x, y], i) => {
      for (const [d, c] of [[5, '#b2965f'], [0, i % 2 ? '#cfc6b4' : '#c3bba9'], [-9, i % 2 ? '#dad2c2' : '#d0c8b7']] as const) { g.fillStyle = c; for (const wrap of [-512, 0, 512]) { g.beginPath(); g.ellipse(x!, y! + wrap + (d > 0 ? 4 : 0), 48 + d, 36 + d, i * 0.7, 0, 7); g.fill(); } }
    });
  }),
  attic: () => paper(256, 512, g => { // old boards in moonlight
    const r = rng(9);
    for (let i = 0; i < 6; i++) { fill(g, ['#5d5590', '#554d86', '#645c99'][i % 3]!, i * 43, 0, 43, 512); fill(g, '#3f3868', i * 43, 0, 3, 512); const cut = Math.floor(r() * 460); fill(g, '#3f3868', i * 43, cut, 43, 4); fill(g, '#352f5a', i * 43 + 10, cut + 12, 4, 4); fill(g, '#352f5a', i * 43 + 30, cut + 12, 4, 4); }
    g.strokeStyle = 'rgba(255,255,255,.06)'; g.lineWidth = 2; for (let i = 0; i < 40; i++) { const x = r() * 256, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2, y + 50); g.stroke(); }
  }),
};
/** The ground picture covers 20 by 20 units. */
export const groundPicture: Record<PlaceId, () => T.CanvasTexture> = {
  room: () => paper(256, 256, g => { for (let i = 0; i < 4; i++) { fill(g, ['#d99a66', '#cf8f5c', '#dfa270', '#d39461'][i]!, i * 64, 0, 64, 256); fill(g, '#b0713f', i * 64, 0, 3, 256); fill(g, '#b0713f', i * 64, (i * 90) % 256, 64, 3); } }),
  kitchen: () => paper(256, 256, g => { fill(g, '#f7dc8f', 0, 0, 256, 256); fill(g, '#fae6a8', 0, 0, 128, 128); fill(g, '#fae6a8', 128, 128, 128, 128); g.strokeStyle = '#e8c66a'; g.lineWidth = 4; g.strokeRect(0, 0, 128, 128); g.strokeRect(128, 128, 128, 128); }),
  garden: () => paper(256, 256, g => { const r = rng(3); fill(g, '#79c057', 0, 0, 256, 256); for (let i = 0; i < 260; i++) { g.strokeStyle = r() < 0.5 ? '#8fd268' : '#66ab47'; g.lineWidth = 4; const x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 10, y - 14); g.stroke(); } }),
  attic: () => paper(256, 256, g => { for (let i = 0; i < 4; i++) { fill(g, ['#3f3566', '#392f5f', '#44396d', '#3c3263'][i]!, i * 64, 0, 64, 256); fill(g, '#2a234a', i * 64, 0, 3, 256); } }),
};
export const stripes = () => paper(128, 128, g => { fill(g, '#ffd23f', 0, 0, 128, 128); g.fillStyle = '#e8332a'; for (const x of [-128, 0, 128]) { g.beginPath(); g.moveTo(x, 128); g.lineTo(x + 64, 128); g.lineTo(x + 192, 0); g.lineTo(x + 128, 0); g.fill(); } });
