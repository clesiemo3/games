// How each hole looks: a raised rim, an inside that fades into the deep, and the crumbs it leaves behind. Drawn at radius 1 and scaled.
import * as THREE from 'three';
import { Build } from './models.ts';

type Look = {
  rim: (turn: number, across: number) => string; // turn 0..1 around, across 0 inner, 1 middle, 2 outer
  wide?: (turn: number) => number; inside: [string, string, string]; swirl?: string; spin?: number; trail: string[]; extra?: (b: Build) => void;
};
const every = (t: number, n: number, share = 0.5) => (t * n) % 1 < share;
const P = Math.PI;
export const LOOKS: Record<string, Look> = {
  pocket: { rim: (_, a) => a === 1 ? '#fff6e2' : '#e8d5b4', inside: ['#4d4470', '#272246', '#100d22'], trail: ['#fff6e2', '#cfc4ea'] },
  button: { rim: (t, a) => a === 1 && every(t, 18) ? '#ffd45e' : '#3f6da8', wide: () => 0.17, inside: ['#4f79ad', '#24395f', '#0f1830'], trail: ['#ffd45e', '#7fa8dc'] },
  drain: { rim: (t, a) => a === 1 ? '#f4f8fb' : every(t, 8, 0.12) ? '#5e6d7c' : '#aebccb', inside: ['#7fd6e0', '#2a8fa8', '#0c3b52'], swirl: '#c6f3f5', spin: 2.4, trail: ['#c6f3f5', '#ffffff'] },
  crumpet: { rim: (t, a) => a === 1 ? (every(t * 1.02, 21, 0.4) ? '#ffe2a0' : '#f3bd62') : '#c47d33', wide: t => 0.19 + Math.sin(t * P * 14) * 0.018, inside: ['#ffcf70', '#b8691f', '#4d2408'], trail: ['#ffe2a0', '#e39a45'], extra: b => { for (let i = 0; i < 17; i++) { const t = i / 17 * P * 2, r = 1.06 + (i % 3) * 0.035; b.ball('#a7622a', 0.022, Math.cos(t) * r, 0.05, Math.sin(t) * r, [1, 0.5, 1], [0, 0, 0], 5); } } },
  catflap: { rim: (t, a) => a === 2 ? '#e58a3a' : every(t, 14, 0.38) ? '#d06f22' : '#ffb566', wide: () => 0.17, inside: ['#ff9fae', '#8c3a55', '#2a0f22'], trail: ['#ffb566', '#ffe3c2'],
    extra: b => { for (const s of [-1, 1]) { const at = (r: number, y: number): [number, number, number] => [Math.cos(-P / 2 + s * 0.58) * r, y, Math.sin(-P / 2 + s * 0.58) * r]; b.put(new THREE.ConeGeometry(0.27, 0.5, 4), '#e58a3a', at(1.2, 0.17), [-0.5, 0.2 * s, -s * 0.42], [1, 1, 0.45]).put(new THREE.ConeGeometry(0.16, 0.32, 4), '#ff9fae', at(1.17, 0.18), [-0.5, 0.2 * s, -s * 0.42], [1, 1, 0.45]); } for (const s of [-1, 1]) for (const k of [-0.13, 0.08]) b.can('#fff6e2', 0.012, 0.012, 0.42, Math.cos(k) * 1.32 * s, -0.17, Math.sin(k) * 1.4 + 0.1, [0, -s * k * 1.4, P / 2], 4); } },
  cuckoo: { rim: (t, a) => a === 1 ? '#b87a45' : '#7d4a28', wide: () => 0.2, inside: ['#caa05c', '#5b3a22', '#1c100a'], trail: ['#f2c14e', '#caa05c'], extra: b => { for (let i = 0; i < 12; i++) { const t = i / 12 * P * 2; b.box('#ffd45e', i % 3 ? 0.07 : 0.14, 0.03, i % 3 ? 0.03 : 0.05, Math.cos(t) * 1.1, 0.045, Math.sin(t) * 1.1, [0, -t, 0], 0.01); } } },
  puddle: { rim: (_, a) => a === 0 ? '#e9fbff' : a === 1 ? '#9bdcf0' : '#5fb4d8', wide: t => 0.15 + Math.sin(t * P * 10) * 0.045 + Math.sin(t * P * 6 + 1) * 0.02, inside: ['#8fdcf2', '#3a83b8', '#123055'], swirl: '#d5f6ff', spin: 0.5, trail: ['#bdeeff', '#7fcbe8'] },
  burrow: { rim: (t, a) => a === 1 ? (every(t, 11, 0.5) ? '#a3714a' : '#8d5d39') : '#6d4427', wide: t => 0.17 + Math.sin(t * P * 18) * 0.02, inside: ['#8d5d39', '#4a2c18', '#180d07'], trail: ['#8cc152', '#a3714a'], extra: b => { for (let i = 0; i < 15; i++) { const t = i / 15 * P * 2 + 0.1; for (const k of [-0.05, 0, 0.05]) b.put(new THREE.ConeGeometry(0.03, 0.19, 4), k ? '#6fa844' : '#8cc152', [Math.cos(t + k) * 1.13, 0.1, Math.sin(t + k) * 1.13], [Math.sin(t) * 0.35 + k * 3, 0, -Math.cos(t) * 0.35 + k * 3]); } } },
  horseshoe: { rim: (t, a) => { const d = Math.abs(t - 0.25); return d < 0.055 ? '#f3f7fa' : a === 1 ? '#f0665b' : '#c93a35'; }, wide: () => 0.2, inside: ['#c9d3de', '#59637a', '#171b2a'], trail: ['#ff8a80', '#f3f7fa'], extra: b => { for (let i = 0; i < 7; i++) { const t = P * 0.9 + i / 6 * P * 1.2; b.box('#7e2320', 0.05, 0.03, 0.06, Math.cos(t) * 1.1, 0.045, Math.sin(t) * 1.1, [0, -t, 0], 0.01); } } },
  galaxy: { rim: (t, a) => { const c = ['#7f5af0', '#c86bfa', '#ff8fd2', '#6fc3ff']; return a === 1 ? c[Math.floor(t * 12) % 4] : '#4a2f9e'; }, wide: () => 0.16, inside: ['#7f5af0', '#3b1d7a', '#0b0524'], swirl: '#ffb8ec', spin: 1.2, trail: ['#ff8fd2', '#6fc3ff', '#fff3b0'], extra: b => { for (let i = 0; i < 9; i++) { const t = i * 2.4, r = 1.03 + (i % 3) * 0.05; b.ball('#fffbe0', 0.028, Math.cos(t) * r, 0.055, Math.sin(t) * r, [1, 1, 1], [0, 0, 0], 5); } } },
  lens: { rim: (t, a) => a === 1 ? '#ffe9a8' : every(t, 36, 0.5) ? '#c9962e' : '#e0b04a', wide: () => 0.17, inside: ['#d5f4fb', '#5fb3cc', '#173a4e'], swirl: '#ffffff', spin: 0.3, trail: ['#ffe9a8', '#bdeeff'], extra: b => { b.can('#8a5a38', 0.09, 0.075, 0.62, 1.03, -0.26, 1.03, [P / 2, 0, -P / 4], 10).can('#e0b04a', 0.1, 0.1, 0.12, 0.88, -0.01, 0.88, [P / 2, 0, -P / 4], 10); } },
  crown: { rim: (t, a) => a === 1 ? (every(t, 16) ? '#ffd45e' : '#fff0b8') : '#e2573f', wide: () => 0.16, inside: ['#f2857a', '#8c2f55', '#2a0f24'], swirl: '#ffd45e', spin: 0.8, trail: ['#ffd45e', '#f2857a', '#7fd6e0'], extra: b => { const c = ['#ffd45e', '#7fd6e0', '#ff8fab', '#8cc152']; for (let i = 0; i < 12; i++) { const t = i / 12 * P * 2; b.put(new THREE.ConeGeometry(0.17, 0.3, 4), i % 2 ? '#e2573f' : '#f0745f', [Math.cos(t) * 1.13, 0.16, Math.sin(t) * 1.13], [0, -t, 0], [0.3, 1, 1.3]).ball(c[i % 4], 0.05, Math.cos(t) * 1.13, 0.33, Math.sin(t) * 1.13, [1, 1, 1], [0, 0, 0], 6); } } },
};

export type HoleParts = { all: THREE.Group; inside: THREE.Mesh; floor: THREE.Mesh; spin: number; deep: THREE.Color; trail: THREE.Color[]; free: () => void };
export function buildHole(id: string): HoleParts {
  const look = LOOKS[id] ?? LOOKS.pocket, all = new THREE.Group(), n = 96, c = new THREE.Color();
  const mesh = (pos: number[], col: number[], idx: number[], mat: THREE.Material) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); all.add(m); return m;
  };
  const sheet = (rows: number, pos: number[], idx: number[]) => { for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); } return pos; };
  const lit = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), plain = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  let pos: number[] = [], col: number[] = [], idx: number[] = [];
  for (let a = 0; a < 3; a++) for (let i = 0; i <= n; i++) {
    const t = i / n, w = look.wide?.(t) ?? 0.13, r = a === 0 ? 0.985 : a === 1 ? 1 + w * 0.5 : 1 + w;
    pos.push(Math.cos(t * P * 2) * r, a === 1 ? 0.05 : a ? 0.012 : 0.03, Math.sin(t * P * 2) * r); c.set(look.rim(t % 1, a)); col.push(c.r, c.g, c.b);
  }
  sheet(2, pos, idx); const rim = mesh(pos, col, idx, lit); rim.receiveShadow = true;
  const [top, mid, deep] = look.inside.map(k => new THREE.Color(k)), glow = look.swirl ? new THREE.Color(look.swirl) : null, tint = new THREE.Color();
  const shade = (t: number, d: number) => { tint.copy(d < 0.35 ? top : mid).lerp(d < 0.35 ? mid : deep, d < 0.35 ? d / 0.35 : (d - 0.35) / 0.65); if (glow) { const s = Math.max(0, Math.sin((t * 3 + d * 1.6) * P * 2)) ** 3; tint.lerp(glow, s * 0.5 * (1 - d * 0.6)); } else if (Math.floor(d * 9) % 3 === 1 && d < 0.5) tint.lerp(top, 0.14); return tint; };
  pos = []; col = []; idx = []; const rows = 18;
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= n; i++) { const d = j / rows, t = i / n, r = 1 - d * 0.16; pos.push(Math.cos(t * P * 2) * r, -d, Math.sin(t * P * 2) * r); shade(t, d); col.push(tint.r, tint.g, tint.b); }
  sheet(rows, pos, idx); const inside = mesh(pos, col, idx, plain);
  pos = []; col = []; idx = [];
  for (let j = 0; j <= 8; j++) for (let i = 0; i <= n; i++) { const r = 0.855 * (1 - j / 8), t = i / n; pos.push(Math.cos(t * P * 2) * r, -0.985, Math.sin(t * P * 2) * r); tint.copy(deep); if (glow) { const s = Math.max(0, Math.sin((t * 3 + 1.6 + j * 0.14) * P * 2)) ** 3; tint.lerp(glow, s * 0.32 * (1 - j / 9)); } col.push(tint.r, tint.g, tint.b); }
  sheet(8, pos, idx); const floor = mesh(pos, col, idx, plain);
  if (look.extra) { const b = new Build(); look.extra(b); const m = new THREE.Mesh(b.done(), lit); m.castShadow = true; all.add(m); }
  return { all, inside, floor, spin: look.spin ?? 0, deep: deep.clone(), trail: look.trail.map(t => new THREE.Color(t)), free: () => { all.traverse(o => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); lit.dispose(); plain.dispose(); } };
}
