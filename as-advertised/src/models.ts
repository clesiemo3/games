// Every toy in the game, built from a few simple solids with painted colours. Enemies face the camera (+z), soldiers face away.
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { BossId, EnemyId, PlaceId, PowerId, WeaponId } from './data.ts';

type Shape = 'box' | 'ball' | 'cyl' | 'cone' | 'ring' | 'dome' | 'pill' | 'soft';
/** shape, colour, position x y z, size x y z, turn x y z */
type Part = [Shape, number, number, number, number, number, number, number, number?, number?, number?];
/** Solids in three levels of detail: 0 for buttons and eyes, 1 for ordinary bodies, 2 for bosses and scenery. */
const make: Record<Shape, (d: number) => T.BufferGeometry> = {
  box: () => new T.BoxGeometry(1, 1, 1),
  ball: d => new T.SphereGeometry(0.5, [5, 8, 14][d], [3, 5, 10][d]),
  cyl: d => new T.CylinderGeometry(0.5, 0.5, 1, [5, 8, 16][d]),
  cone: d => new T.ConeGeometry(0.5, 1, [5, 8, 14][d]),
  ring: d => new T.TorusGeometry(0.4, 0.12, [3, 4, 7][d], [7, 10, 18][d]),
  dome: d => new T.SphereGeometry(0.5, [6, 9, 16][d], [2, 4, 7][d], 0, Math.PI * 2, 0, Math.PI / 2),
  pill: d => new T.CapsuleGeometry(0.28, 0.44, [1, 2, 5][d], [5, 7, 12][d]),
  soft: d => new T.CylinderGeometry(0.4, 0.5, 1, [6, 9, 18][d], 1),
};
const cache = new Map<string, T.BufferGeometry>();
const colour = new T.Color(), matrix = new T.Matrix4(), turn = new T.Quaternion(), euler = new T.Euler(), size = new T.Vector3(), place = new T.Vector3();
export function build(parts: Part[], scale = 1): T.BufferGeometry {
  const made = parts.map(([shape, hex, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0]) => {
    const wide = Math.max(sx, sy, sz) * scale, d = wide < 0.32 ? 0 : wide < 1 ? 1 : 2, id = shape + d;
    let base = cache.get(id);
    if (!base) { const g = make[shape](d); base = g.index ? g.toNonIndexed() : g; base.deleteAttribute('uv'); cache.set(id, base); }
    const g = base.clone();
    g.applyMatrix4(matrix.compose(place.set(x, y, z), turn.setFromEuler(euler.set(rx, ry, rz)), size.set(sx, sy, sz)));
    colour.setHex(hex);
    const n = g.attributes.position!.count, c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { c[i * 3] = colour.r; c[i * 3 + 1] = colour.g; c[i * 3 + 2] = colour.b; }
    g.setAttribute('color', new T.BufferAttribute(c, 3));
    return g;
  });
  const all = mergeGeometries(made);
  made.forEach(g => g.dispose());
  if (scale !== 1) all.scale(scale, scale, scale);
  return all;
}
const INK = 0x2b2440, WHITE = 0xfffaf0, BRASS = 0xf2b632, STEEL = 0xb9c4d6;
const eyes = (y: number, z: number, gap: number, s: number, angry = false): Part[] => [
  ...[-1, 1].flatMap((k): Part[] => [['ball', WHITE, k * gap, y, z, s, s, s * 0.6], ['ball', INK, k * gap * 0.85, y - s * 0.05, z + s * 0.26, s * 0.5, s * 0.55, s * 0.3],
    ...(angry ? [['box', INK, k * gap, y + s * 0.55, z + s * 0.2, s * 1.15, s * 0.24, s * 0.3, 0, 0, k * 0.45] as Part] : [])]),
];
const windKey = (x: number, y: number, z: number, s: number): Part[] => [['cyl', BRASS, x, y, z, 0.1 * s, 0.1 * s, 0.3 * s, Math.PI / 2], ['ring', BRASS, x - 0.17 * s, y, z - 0.16 * s, 0.36 * s, 0.36 * s, 0.36 * s], ['ring', BRASS, x + 0.17 * s, y, z - 0.16 * s, 0.36 * s, 0.36 * s, 0.36 * s]];

export const COAT = 0x0f9b8e, HAT = 0xf6b93b;
const soldierParts: Part[] = [
  ['box', INK, -0.12, 0.09, 0, 0.17, 0.18, 0.24], ['box', INK, 0.12, 0.09, 0, 0.17, 0.18, 0.24],
  ['cyl', WHITE, -0.12, 0.26, 0, 0.16, 0.2, 0.17], ['cyl', WHITE, 0.12, 0.26, 0, 0.16, 0.2, 0.17],
  ['soft', COAT, 0, 0.53, 0, 0.5, 0.4, 0.36], ['cyl', WHITE, 0, 0.38, 0, 0.5, 0.06, 0.37],
  ['box', WHITE, 0, 0.55, 0.17, 0.07, 0.42, 0.05, 0.06, 0, 0.62], ['box', WHITE, 0, 0.55, 0.17, 0.07, 0.42, 0.05, 0.06, 0, -0.62],
  ['pill', COAT, -0.25, 0.54, -0.06, 0.24, 0.32, 0.26, 0.7], ['pill', COAT, 0.25, 0.54, -0.1, 0.24, 0.32, 0.26, 1.1],
  ['ball', 0xe9b48c, 0.24, 0.5, -0.24, 0.14, 0.14, 0.14],
  ['ball', 0xe9b48c, 0, 0.83, 0, 0.34, 0.32, 0.32],
  ['cyl', HAT, 0, 1.06, 0, 0.36, 0.32, 0.36], ['cyl', INK, 0, 0.93, 0, 0.39, 0.06, 0.39], ['cyl', 0xffd466, 0, 1.22, 0, 0.4, 0.05, 0.4],
  ['ball', 0xe8553f, 0, 1.32, 0, 0.16, 0.18, 0.16],
  ['cyl', 0x6b4a34, 0.24, 0.55, -0.36, 0.09, 0.5, 0.09, Math.PI / 2], ['cyl', STEEL, 0.24, 0.55, -0.62, 0.12, 0.12, 0.12, Math.PI / 2],
];
export const soldier = () => build(soldierParts, 0.8);
export const key = () => build(windKey(0, 0, 0, 0.72).map(p => { const q = [...p] as Part; q[4] = -q[4]; return q; }), 0.8);

/** One soldier in fine detail with a face, for the home screen icon. */
export const portrait = () => { const g = build([...soldierParts, ...eyes(0.85, 0.16, 0.075, 0.1).map((p): Part => { const q = [...p] as Part; q[4] = -q[4]; return q; }), ['ball', 0xf08a7a, -0.12, 0.77, -0.13, 0.08, 0.05, 0.04], ['ball', 0xf08a7a, 0.12, 0.77, -0.13, 0.08, 0.05, 0.04], ['ball', INK, 0, 0.75, -0.155, 0.08, 0.035, 0.03]], 8); g.scale(0.125, 0.125, 0.125); return g; };

/** What marches at you in each place: the plain one, the fast one and the big one. */
const ROBOT: Part[] = [
  ['box', 0xd9483b, 0, 0.42, 0, 0.56, 0.46, 0.4], ['box', 0xffd466, 0, 0.42, 0.2, 0.34, 0.22, 0.04], ['ball', 0x3fb6a8, -0.07, 0.42, 0.23, 0.1, 0.1, 0.05], ['ball', 0xe8553f, 0.08, 0.42, 0.23, 0.1, 0.1, 0.05],
  ['box', STEEL, 0, 0.83, 0, 0.48, 0.34, 0.4], ['cyl', STEEL, 0, 1.07, 0, 0.05, 0.16, 0.05], ['ball', 0xe8553f, 0, 1.17, 0, 0.13, 0.13, 0.13],
  ...eyes(0.86, 0.2, 0.12, 0.17), ['box', INK, 0, 0.72, 0.2, 0.22, 0.04, 0.03],
  ['box', INK, -0.15, 0.1, 0.02, 0.18, 0.2, 0.3], ['box', INK, 0.15, 0.1, 0.02, 0.18, 0.2, 0.3],
  ['cyl', STEEL, -0.36, 0.44, 0.1, 0.13, 0.36, 0.13, 1.2], ['cyl', STEEL, 0.36, 0.44, 0.1, 0.13, 0.36, 0.13, 1.2],
];
const MOUSE: Part[] = [
  ['ball', 0x8d97b5, 0, 0.27, -0.05, 0.5, 0.46, 0.7], ['ball', 0xf7b0b8, -0.2, 0.52, 0.02, 0.28, 0.28, 0.08], ['ball', 0xf7b0b8, 0.2, 0.52, 0.02, 0.28, 0.28, 0.08],
  ['ball', 0xe8553f, 0, 0.25, 0.33, 0.11, 0.11, 0.11], ...eyes(0.36, 0.22, 0.11, 0.12), ['cyl', BRASS, 0, 0.55, -0.16, 0.05, 0.2, 0.05], ['ring', BRASS, 0, 0.7, -0.16, 0.26, 0.26, 0.26],
  ['cyl', INK, -0.22, 0.1, 0, 0.2, 0.07, 0.2, 0, 0, Math.PI / 2], ['cyl', INK, 0.22, 0.1, 0, 0.2, 0.07, 0.2, 0, 0, Math.PI / 2],
];
const DRUM: Part[] = [
  ['cyl', 0x3b6fc4, 0, 0.95, 0, 1.7, 1.1, 1.5], ['cyl', BRASS, 0, 1.5, 0, 1.78, 0.12, 1.58], ['cyl', BRASS, 0, 0.4, 0, 1.78, 0.12, 1.58], ['cyl', WHITE, 0, 1.57, 0, 1.6, 0.06, 1.4],
  ['dome', 0xd9483b, 0, 1.6, 0, 0.9, 1, 0.9], ...eyes(1.12, 0.74, 0.32, 0.42, true), ['box', INK, 0, 0.72, 0.74, 0.7, 0.12, 0.06], ['box', WHITE, -0.18, 0.7, 0.77, 0.12, 0.1, 0.04], ['box', WHITE, 0.18, 0.7, 0.77, 0.12, 0.1, 0.04],
  ['box', INK, -0.45, 0.17, 0.1, 0.5, 0.34, 0.8], ['box', INK, 0.45, 0.17, 0.1, 0.5, 0.34, 0.8], ['ball', BRASS, -0.94, 1, 0.3, 0.42, 0.42, 0.42], ['ball', BRASS, 0.94, 1, 0.3, 0.42, 0.42, 0.42],
];
const jelly = (main: number, light: number): Part[] => [
  ['soft', main, 0, 0.3, 0, 0.84, 0.5, 0.8], ['dome', main, 0, 0.54, 0, 0.68, 0.62, 0.66], ['ball', light, -0.17, 0.7, 0.14, 0.16, 0.2, 0.12], ['cyl', light, 0, 0.07, 0, 0.94, 0.1, 0.9],
  ...eyes(0.46, 0.34, 0.15, 0.2), ['ball', INK, 0, 0.27, 0.4, 0.16, 0.1, 0.06],
];
const PEAS: Part[] = [
  ['ball', 0xe03e58, 0, 0.32, 0, 0.6, 0.58, 0.58], ['ball', 0xff9aa8, -0.13, 0.47, 0.18, 0.14, 0.12, 0.08], ['cyl', 0x5e8f3a, 0.06, 0.72, 0, 0.05, 0.36, 0.05, 0, 0, -0.35], ['ball', 0x7fc04a, 0.2, 0.84, 0, 0.26, 0.08, 0.16, 0, 0, 0.3], ...eyes(0.37, 0.24, 0.12, 0.17, true),
];
const FLAN: Part[] = [
  ['cyl', WHITE, 0, 0.09, 0, 2.2, 0.12, 1.9], ['soft', 0xffcf5c, 0, 0.62, 0, 1.75, 1, 1.5], ['cyl', 0x9c4a1a, 0, 1.13, 0, 1.44, 0.14, 1.24], ['ball', 0x9c4a1a, -0.62, 0.9, 0.4, 0.26, 0.6, 0.2], ['ball', 0x9c4a1a, 0.55, 0.98, 0.44, 0.24, 0.42, 0.2],
  ['ball', WHITE, 0, 1.32, 0, 0.6, 0.4, 0.6], ['ball', 0xe03e58, 0, 1.6, 0, 0.32, 0.32, 0.32], ...eyes(0.75, 0.66, 0.3, 0.38, true), ['ball', INK, 0, 0.42, 0.72, 0.42, 0.18, 0.1],
];
const BEETLE: Part[] = [
  ['ball', 0x6d49c9, 0, 0.4, -0.04, 0.76, 0.58, 0.74], ['box', INK, 0, 0.6, -0.1, 0.04, 0.24, 0.62], ['ball', 0xff9d5c, -0.2, 0.6, 0.06, 0.16, 0.1, 0.16], ['ball', 0xff9d5c, 0.2, 0.6, 0.06, 0.16, 0.1, 0.16],
  ['ball', INK, 0, 0.36, 0.32, 0.42, 0.36, 0.3], ...eyes(0.44, 0.44, 0.11, 0.17), ['cyl', INK, -0.14, 0.7, 0.36, 0.035, 0.3, 0.035, 0.3, 0, 0.4], ['cyl', INK, 0.14, 0.7, 0.36, 0.035, 0.3, 0.035, 0.3, 0, -0.4],
  ...[-0.2, 0.05, 0.28].flatMap((z): Part[] => [['cyl', INK, -0.36, 0.14, z, 0.07, 0.3, 0.07, 0, 0, -0.5], ['cyl', INK, 0.36, 0.14, z, 0.07, 0.3, 0.07, 0, 0, 0.5]]),
];
const HOPPER: Part[] = [
  ['ball', 0xc7e04a, 0, 0.36, -0.05, 0.38, 0.38, 0.78], ['ball', 0xe2f27a, 0, 0.48, 0.28, 0.38, 0.36, 0.34], ...eyes(0.57, 0.4, 0.13, 0.17), ...[-1, 1].flatMap((s): Part[] => [ // thigh up to the knee, shin down to the ground, front leg
    ['cyl', 0x7d9c22, s * 0.21, 0.46, -0.26, 0.09, 0.46, 0.09, -0.72, 0, s * -0.25], ['cyl', 0x7d9c22, s * 0.28, 0.31, -0.44, 0.06, 0.64, 0.06, 0.19, 0, s * 0.06], ['cyl', 0x7d9c22, s * 0.2, 0.16, 0.16, 0.06, 0.36, 0.06, 0, 0, s * 0.4],
  ]),
];
const SNAIL: Part[] = [
  ['pill', 0xf0a07a, 0, 0.28, 0.2, 1.7, 0.5, 2, 0], ['ball', 0xd65a86, 0, 1.02, -0.25, 1.5, 1.6, 1.3], ['ring', 0xffd0dd, 0, 1.05, 0.34, 1.35, 1.35, 0.8], ['ring', 0xffd0dd, 0, 1.05, 0.44, 0.7, 0.7, 0.6],
  ['cyl', 0xf0a07a, -0.36, 0.72, 0.72, 0.13, 0.7, 0.13, 0.2], ['cyl', 0xf0a07a, 0.36, 0.72, 0.72, 0.13, 0.7, 0.13, 0.2], ...eyes(1.1, 0.8, 0.36, 0.34, true), ['ball', INK, 0, 0.36, 0.85, 0.36, 0.1, 0.1],
];
const DUST: Part[] = [
  ['ball', 0xd9d2f0, 0, 0.38, 0, 0.7, 0.64, 0.64], ['ball', 0xc4bae6, -0.24, 0.25, 0.08, 0.36, 0.34, 0.36], ['ball', 0xc4bae6, 0.25, 0.27, -0.05, 0.38, 0.36, 0.36], ['ball', 0xefeafc, 0.08, 0.56, -0.08, 0.4, 0.34, 0.4],
  ['ball', 0xd9d2f0, -0.15, 0.82, -0.04, 0.17, 0.5, 0.13, 0, 0, 0.15], ['ball', 0xd9d2f0, 0.15, 0.82, -0.04, 0.17, 0.5, 0.13, 0, 0, -0.25], ['ball', 0xf4a9c0, -0.15, 0.82, 0.02, 0.09, 0.34, 0.08, 0, 0, 0.15], ['ball', 0xf4a9c0, 0.15, 0.82, 0.02, 0.09, 0.34, 0.08, 0, 0, -0.25],
  ...eyes(0.44, 0.28, 0.13, 0.17), ['ball', 0xf07a9c, 0, 0.33, 0.33, 0.09, 0.07, 0.06],
];
const MOTH: Part[] = [
  ['ball', 0xf3d9a4, 0, 0.6, 0, 0.26, 0.28, 0.52], ['ball', 0xf0a24a, -0.34, 0.68, 0, 0.56, 0.08, 0.5, 0, 0, 0.35], ['ball', 0xf0a24a, 0.34, 0.68, 0, 0.56, 0.08, 0.5, 0, 0, -0.35], ['ball', 0x8a3f5c, -0.38, 0.73, 0.04, 0.2, 0.08, 0.2, 0, 0, 0.35], ['ball', 0x8a3f5c, 0.38, 0.73, 0.04, 0.2, 0.08, 0.2, 0, 0, -0.35], ...eyes(0.66, 0.24, 0.09, 0.14),
];
const TRUNK: Part[] = [
  ['box', 0xb0603a, 0, 0.62, 0, 1.8, 0.8, 1.2], ['box', 0xc97a4c, 0, 1.3, -0.16, 1.8, 0.42, 1.1, -0.32], ['box', INK, 0, 1.06, 0.3, 1.6, 0.14, 0.6], ...[-0.6, -0.2, 0.2, 0.6].map((x): Part => ['cone', WHITE, x, 1.02, 0.6, 0.2, 0.26, 0.14]),
  ['box', BRASS, -0.62, 0.62, 0.61, 0.14, 0.82, 0.04], ['box', BRASS, 0.62, 0.62, 0.61, 0.14, 0.82, 0.04], ...eyes(1.42, 0.38, 0.36, 0.4, true), ['ball', 0xf07a9c, 0, 0.86, 0.66, 0.5, 0.4, 0.12],
  ['cyl', INK, -0.6, 0.12, 0.3, 0.26, 0.24, 0.26], ['cyl', INK, 0.6, 0.12, 0.3, 0.26, 0.24, 0.26],
];
const JACK: Part[] = [
  ['box', 0x7a4cc4, 0, 0.42, 0, 1, 0.84, 0.9], ['box', BRASS, 0, 0.42, 0.46, 0.5, 0.5, 0.04, 0, 0, 0.78], ['cyl', WHITE, 0, 1, 0, 0.26, 0.4, 0.26], ['ring', 0xe8553f, 0, 0.94, 0, 0.5, 0.5, 0.5, Math.PI / 2], ['ring', 0xe8553f, 0, 1.12, 0, 0.5, 0.5, 0.5, Math.PI / 2],
  ['ball', 0xffe0c0, 0, 1.46, 0, 0.56, 0.54, 0.52], ['cone', 0x3fb6a8, 0, 1.86, 0, 0.5, 0.5, 0.5], ['ball', BRASS, 0, 2.12, 0, 0.16, 0.16, 0.16], ...eyes(1.5, 0.22, 0.13, 0.17, true), ['ball', 0xe8553f, 0, 1.4, 0.28, 0.14, 0.14, 0.12],
];
const potLid: Part[] = [['cyl', STEEL, 0, 0.5, 0.52, 0.96, 0.08, 0.96, Math.PI / 2], ['ring', 0x7f8ba3, 0, 0.5, 0.56, 0.9, 0.9, 0.5], ['ball', 0xe8553f, 0, 0.5, 0.62, 0.2, 0.2, 0.16]];
const doubled = (parts: Part[], light: number, top: number): Part[] => [...parts.map((p): Part => { const q = [...p] as Part; for (const i of [2, 3, 4, 5, 6, 7]) q[i] = (q[i] as number) * 1.35; return q; }), ['ball', light, 0, top, 0, 0.46, 0.4, 0.46], ['ball', INK, -0.09, top + 0.04, 0.2, 0.08, 0.1, 0.05], ['ball', INK, 0.09, top + 0.04, 0.2, 0.08, 0.1, 0.05]];

const CAST: Record<PlaceId, { walker: Part[]; runner: Part[]; brute: Part[]; light: number; top: number }> = {
  room: { walker: ROBOT, runner: MOUSE, brute: DRUM, light: 0xffd466, top: 1.54 },
  kitchen: { walker: jelly(0xff7a3d, 0xffc08a), runner: PEAS, brute: FLAN, light: 0x9be06a, top: 1.2 },
  garden: { walker: BEETLE, runner: HOPPER, brute: SNAIL, light: 0xff9d5c, top: 1.1 },
  attic: { walker: DUST, runner: MOTH, brute: TRUNK, light: 0xf4a9c0, top: 1.2 },
};
/** The enemies of one place, one shape for each kind. The armoured one is a separate shell worn by the plain one. */
export function enemyShapes(p: PlaceId): Record<EnemyId | 'shell', T.BufferGeometry> {
  const c = CAST[p];
  return {
    walker: build(c.walker), runner: build(c.runner), zig: build(c.runner), brute: build(c.brute), shield: build(c.walker), shell: build(potLid),
    splitter: build(doubled(c.walker, c.light, c.top)), mini: build(c.walker, 0.72), jack: build(JACK),
  };
}
export const POP: Record<PlaceId, number[]> = { room: [0xd9483b, 0xffd466, 0xb9c4d6], kitchen: [0xff7a3d, 0xffc08a, 0xe03e58], garden: [0x6d49c9, 0xff9d5c, 0xc7e04a], attic: [0xd9d2f0, 0xf4a9c0, 0xf3d9a4] };

export const bossShapes: Record<BossId, () => T.BufferGeometry> = {
  crank: () => build([
    ['box', 0xd9483b, 0, 1.75, 0, 2.6, 1.7, 1.7], ['box', 0xffd466, 0, 1.75, 0.87, 1.5, 0.95, 0.08], ['cyl', INK, -0.35, 1.8, 0.94, 0.5, 0.06, 0.5, Math.PI / 2], ['cyl', 0x3fb6a8, 0.35, 1.8, 0.94, 0.5, 0.06, 0.5, Math.PI / 2],
    ['box', STEEL, 0, 3.25, 0, 1.9, 1.15, 1.4], ['box', INK, 0, 2.93, 0.72, 1.1, 0.24, 0.06], ...[-0.36, 0, 0.36].map((x): Part => ['box', WHITE, x, 2.93, 0.76, 0.2, 0.18, 0.04]), ...eyes(3.42, 0.72, 0.45, 0.58, true),
    ['cyl', 0x3b3f74, 0, 3.95, 0, 1.6, 0.4, 1.4], ['cyl', INK, 0, 3.82, 0.3, 1.9, 0.08, 1.7], ['ball', BRASS, 0, 4.02, 0.68, 0.4, 0.4, 0.14], ['ball', 0xe8553f, 0, 4.3, 0, 0.4, 0.5, 0.4],
    ['box', INK, -0.7, 0.45, 0.1, 0.9, 0.9, 1.4], ['box', INK, 0.7, 0.45, 0.1, 0.9, 0.9, 1.4], ['cyl', STEEL, -1.55, 1.8, 0.3, 0.5, 1.4, 0.5, -0.9], ['cyl', STEEL, 1.55, 1.8, 0.3, 0.5, 1.4, 0.5, -0.9],
    ['ball', 0xffd466, -1.6, 1.35, 0.95, 0.85, 0.85, 0.85], ['ball', 0xffd466, 1.6, 1.35, 0.95, 0.85, 0.85, 0.85], ...windKey(0, 2.4, -1, 3.4),
  ]),
  wobble: () => build([
    ['cyl', WHITE, 0, 0.12, 0, 5, 0.2, 4.2], ['soft', 0xe03e8a, 0, 1, 0, 4, 1.7, 3.4], ['cyl', 0xffc3dd, 0, 1.85, 0, 3.3, 0.22, 2.8], ['soft', 0x8a5be0, 0, 2.55, 0, 2.9, 1.3, 2.4], ['cyl', 0xd9c3ff, 0, 3.2, 0, 2.4, 0.18, 2],
    ['dome', 0x3fc4b4, 0, 3.25, 0, 2.1, 1.7, 1.8], ['ball', 0xe03e58, 0, 4.3, 0, 0.62, 0.62, 0.62], ['cyl', 0x5e8f3a, 0.1, 4.75, 0, 0.07, 0.5, 0.07, 0, 0, -0.3],
    ...eyes(2.7, 1.16, 0.55, 0.72, true), ['ball', INK, 0, 1.55, 1.52, 1.5, 0.6, 0.3], ['box', WHITE, -0.3, 1.74, 1.66, 0.26, 0.24, 0.08], ['box', WHITE, 0.3, 1.74, 1.66, 0.26, 0.24, 0.08],
    ...[-1.5, -0.5, 0.6, 1.5].map((x): Part => ['ball', 0xffc3dd, x, 0.6 + Math.abs(x) * 0.2, 1.45 - Math.abs(x) * 0.25, 0.3, 0.36, 0.2]),
  ]),
  gnorbert: () => build([
    ['box', INK, -0.6, 0.3, 0.2, 0.9, 0.6, 1.5], ['box', INK, 0.6, 0.3, 0.2, 0.9, 0.6, 1.5], ['soft', 0x2f6fc0, 0, 1.55, 0, 2.7, 2, 2.1], ['cyl', INK, 0, 1.25, 0, 2.68, 0.3, 2.12], ['box', BRASS, 0, 1.25, 1.06, 0.6, 0.5, 0.1],
    ['ball', 0xf2b48c, 0, 2.85, 0.1, 1.7, 1.4, 1.5], ['cone', WHITE, 0, 1.95, 0.75, 1.9, 2, 1, Math.PI], ['ball', WHITE, -0.5, 2.62, 0.75, 0.9, 0.4, 0.45, 0, 0, 0.3], ['ball', WHITE, 0.5, 2.62, 0.75, 0.9, 0.4, 0.45, 0, 0, -0.3],
    ['ball', 0xe8806a, 0, 2.86, 0.95, 0.52, 0.46, 0.46], ...eyes(3.12, 0.74, 0.38, 0.4, true), ['cone', 0xd9382f, 0, 4.25, 0, 1.9, 2.3, 1.75], ['cyl', 0xf26a5c, 0, 3.3, 0, 1.85, 0.26, 1.7],
    ['pill', 0x2f6fc0, -1.4, 1.85, 0.3, 1, 1.4, 1, -0.8], ['pill', 0x2f6fc0, 1.45, 1.85, 0.3, 1, 1.4, 1, -0.8], ['cyl', 0x9b6a3c, 1.75, 1.9, 0.85, 0.16, 3.4, 0.16], ['box', STEEL, 1.75, 3.7, 0.85, 0.8, 0.8, 0.12], ['ball', 0xf2b48c, 1.65, 1.42, 0.88, 0.5, 0.46, 0.46], ['ball', 0xf2b48c, -1.42, 1.35, 0.85, 0.46, 0.46, 0.46],
  ]),
  tock: () => build([
    ['box', 0x7a4526, 0, 0.35, 0, 2.7, 0.7, 1.7], ['box', 0x9c5c34, 0, 2.1, 0, 2, 3, 1.35], ['box', 0x3a2030, 0, 2.05, 0.69, 1.3, 2.3, 0.05], ['cyl', BRASS, 0.12, 2.1, 0.74, 0.08, 1.7, 0.06, 0, 0, 0.12], ['cyl', BRASS, 0.24, 1.25, 0.78, 0.66, 0.08, 0.66, Math.PI / 2],
    ['box', 0x7a4526, 0, 4.2, 0, 2.7, 1.9, 1.6], ['cyl', 0xfff3d6, 0, 4.2, 0.82, 1.65, 0.08, 1.65, Math.PI / 2], ['ring', BRASS, 0, 4.2, 0.84, 2, 2, 0.8], ...eyes(4.42, 0.88, 0.34, 0.44, true),
    ['box', INK, -0.22, 3.95, 0.9, 0.5, 0.1, 0.06, 0, 0, 0.35], ['box', INK, 0.22, 3.95, 0.9, 0.5, 0.1, 0.06, 0, 0, -0.35], ['cone', 0x9c5c34, 0, 5.5, 0, 1.6, 0.8, 1.2], ['ball', BRASS, -1.15, 5.35, 0, 0.36, 0.5, 0.36], ['ball', BRASS, 1.15, 5.35, 0, 0.36, 0.5, 0.36], ['ball', BRASS, 0, 6, 0, 0.36, 0.44, 0.36],
    ['ball', BRASS, -0.95, 0.12, 0.9, 0.7, 0.4, 0.6], ['ball', BRASS, 0.95, 0.12, 0.9, 0.7, 0.4, 0.6],
  ]),
};
/** What comes down on a marked strip of road. */
export const slamShapes: Record<BossId, () => T.BufferGeometry> = {
  crank: () => build([['ball', 0xffd466, 0, 0.8, 0, 2, 1.6, 2], ['cyl', STEEL, 0, 2.6, 0, 0.8, 2.6, 0.8], ['box', INK, 0, 0.75, 0.96, 1.2, 0.08, 0.08]]),
  wobble: () => build([['ball', 0xdfe6f2, 0, 0.3, 0, 2, 0.6, 2.4], ['cyl', STEEL, 0, 2, -0.8, 0.34, 3.6, 0.34, -0.2]]),
  gnorbert: () => build([['ball', INK, 0, 0.5, 0.2, 1.8, 1, 2.6], ['cyl', 0x4a3a5c, 0, 1.8, -0.4, 1.5, 2.6, 1.5], ['cyl', 0xd9382f, 0, 3, -0.4, 1.7, 0.4, 1.7]]),
  tock: () => build([['cyl', BRASS, 0, 0.95, 0, 1.9, 0.5, 1.9, Math.PI / 2], ['ring', 0xffe08a, 0, 0.95, 0.1, 2, 2, 1.8], ['cyl', BRASS, 0, 3.2, 0, 0.2, 3, 0.2]]),
};

export const crateShape = () => build([
  ['box', 0xc98a4b, 0, 0.8, 0, 2.2, 1.6, 1.5], ['box', 0x8f5a2c, 0, 1.55, 0, 2.32, 0.18, 1.62], ['box', 0x8f5a2c, 0, 0.09, 0, 2.32, 0.18, 1.62],
  ['box', 0x8f5a2c, -1.05, 0.8, 0, 0.2, 1.6, 1.62], ['box', 0x8f5a2c, 1.05, 0.8, 0, 0.2, 1.6, 1.62], ['box', 0x9e6632, 0, 1.63, 0, 1.9, 0.06, 0.12],
]);
export const barrelShape = () => build([
  ['cyl', 0xd9382f, 0, 0.85, 0, 2, 1.7, 2], ['cyl', 0x8c1f1c, 0, 1.55, 0, 2.1, 0.16, 2.1], ['cyl', 0x8c1f1c, 0, 0.16, 0, 2.1, 0.16, 2.1], ['cyl', 0xffd466, 0, 0.85, 0, 2.03, 0.7, 2.03], ['cyl', INK, 0.3, 1.85, 0, 0.1, 0.5, 0.1, 0, 0, -0.4], ['ball', 0xffb03a, 0.42, 2.12, 0, 0.26, 0.3, 0.26],
]);
export const gatePost = () => build([['cyl', WHITE, 0, 1.55, 0, 0.26, 3.1, 0.26], ['ball', BRASS, 0, 3.2, 0, 0.42, 0.42, 0.42], ['cyl', BRASS, 0, 0.1, 0, 0.5, 0.2, 0.5]]);
/** The prize shown floating over a crate. */
export const prizeShapes: Record<WeaponId | 'squad' | 'coins', () => T.BufferGeometry> = {
  pea: () => build([['cyl', 0x4fae4a, 0, 0, 0, 0.3, 1.3, 0.3, 0, 0, 1.2]]),
  rattle: () => build([['cyl', STEEL, 0, 0, 0, 0.62, 0.5, 0.62, 0, 0, Math.PI / 2], ...[0, 1, 2, 3, 4].map((i): Part => ['cyl', 0x5a6478, 0.66, Math.sin(i * 1.257) * 0.2, Math.cos(i * 1.257) * 0.2, 0.14, 0.9, 0.14, 0, 0, Math.PI / 2]), ['cyl', 0xe8553f, 0.28, 0, 0, 0.72, 0.14, 0.72, 0, 0, Math.PI / 2], ['box', 0x6b4a34, -0.5, -0.24, 0, 0.5, 0.26, 0.2, 0, 0, 0.6]], 1.05),
  fan: () => build([['cone', 0xffd466, 0.25, 0, 0, 1, 1.2, 1, 0, 0, Math.PI / 2], ['cyl', 0xe8553f, -0.4, 0, 0, 0.3, 0.5, 0.3, 0, 0, Math.PI / 2], ...[0xe8553f, 0x3fb6a8, 0x7a4cc4, 0xff8fb0].map((c, i): Part => ['box', c, 0.95 + (i % 2) * 0.2, (i - 1.5) * 0.28, 0, 0.16, 0.16, 0.1, 0, 0, i])], 0.95),
  rocket: () => build([['cyl', 0xe8553f, 0, 0, 0, 0.46, 1, 0.46, 0, 0, -1.2], ['cone', 0xffd466, 0.65, 0.26, 0, 0.6, 0.5, 0.6, 0, 0, -1.2], ['cyl', 0xc98a4b, -0.7, -0.4, 0, 0.09, 1.1, 0.09, 0, 0, -1.2]]),
  pencil: () => build([['cyl', 0xf6b93b, 0, 0, 0, 0.36, 1.3, 0.36, 0, 0, -1.2], ['cone', 0xffe0c0, 0.75, 0.3, 0, 0.36, 0.36, 0.36, 0, 0, -1.2], ['cyl', 0xff8fb0, -0.72, -0.28, 0, 0.37, 0.24, 0.37, 0, 0, -1.2]], 1.05),
  squad: () => build(soldierParts.map((p): Part => { const q = [...p] as Part; q[3] -= 0.7; return q; }), 1.15),
  coins: () => build([['cyl', BRASS, 0, 0, 0, 0.9, 0.16, 0.9, Math.PI / 2], ['cyl', 0xffd978, 0, 0, 0, 0.66, 0.2, 0.66, Math.PI / 2]]),
};
/** What floats inside a power bubble. */
export const powerShapes: Record<PowerId, () => T.BufferGeometry> = {
  double: () => build([['box', 0xffd23f, 0.1, 0.24, 0, 0.26, 0.66, 0.2, 0, 0, -0.5], ['box', 0xffd23f, -0.1, -0.24, 0, 0.26, 0.66, 0.2, 0, 0, -0.5], ['box', 0xffd23f, 0, 0, 0, 0.6, 0.2, 0.2, 0, 0, 0.25]], 1.15),
  shield: () => build([['cyl', STEEL, 0, 0.08, 0, 0.95, 0.16, 0.8, Math.PI / 2], ['cone', STEEL, 0, -0.42, 0, 0.9, 0.6, 0.16, Math.PI], ['cyl', 0x1f8fe0, 0, 0.08, 0.06, 0.6, 0.14, 0.5, Math.PI / 2], ['ball', BRASS, 0, 0.08, 0.14, 0.24, 0.24, 0.14]]),
  freeze: () => build([0, 1, 2].flatMap((i): Part[] => [['box', 0xe6f8ff, 0, 0, 0, 0.14, 1.15, 0.14, 0, 0, i * Math.PI / 3]]).concat([['ball', 0x7fd3ff, 0, 0, 0, 0.36, 0.36, 0.3]])),
  coins: () => build([['cyl', BRASS, -0.14, -0.14, 0, 0.7, 0.14, 0.7, Math.PI / 2], ['cyl', 0xffd978, 0.16, 0.16, 0.14, 0.7, 0.14, 0.7, Math.PI / 2]]),
};
/** Flying bullets, nose towards -z. */
export const bulletShapes: Record<WeaponId, () => T.BufferGeometry> = {
  pea: () => build([['ball', 0x7ed957, 0, 0, 0, 0.24, 0.24, 0.42]]),
  rattle: () => build([['ball', 0xffe08a, 0, 0, 0, 0.15, 0.15, 0.55]]),
  fan: () => build([['box', 0xffffff, 0, 0, 0, 0.17, 0.1, 0.34, 0, 0, 0.5]]),
  rocket: () => build([['cyl', 0xe8553f, 0, 0, 0, 0.26, 0.5, 0.26, Math.PI / 2], ['cone', 0xffd466, 0, 0, -0.38, 0.32, 0.3, 0.32, -Math.PI / 2], ['ball', 0xffb03a, 0, 0, 0.42, 0.2, 0.2, 0.44]]),
  pencil: () => build([['cyl', 0xf6b93b, 0, 0, 0, 0.15, 0.7, 0.15, Math.PI / 2], ['cone', 0x2b2440, 0, 0, -0.43, 0.15, 0.2, 0.15, -Math.PI / 2], ['cyl', 0xff8fb0, 0, 0, 0.38, 0.16, 0.12, 0.16, Math.PI / 2]]),
};
export const ballShape = () => build([['ball', 0xe8553f, 0, 0, 0, 1, 1, 1], ['cyl', WHITE, 0, 0, 0, 1.01, 0.22, 1.01], ['ball', 0xffd466, 0, 0.42, 0, 0.36, 0.24, 0.36]]);

/** Big things beside the road. */
export const scenery: Record<PlaceId, () => T.BufferGeometry[]> = {
  room: () => [
    build([['box', 0xe8553f, 0, 1, 0, 2, 2, 2], ['box', WHITE, 0, 1, 1.01, 1.4, 1.4, 0.03], ['box', 0x3b6fc4, 0.3, 3, -0.1, 1.9, 1.9, 1.9, 0, 0.5], ['box', 0xffd466, 0, 4.8, 0, 1.6, 1.6, 1.6, 0, 0.2]]),
    build([['cyl', 0x3fb6a8, 0, 2.6, 0, 1, 5.2, 1], ['cone', 0x3fb6a8, 0, 5.7, 0, 0.9, 1, 0.9], ['cyl', WHITE, 0, 1.4, 0, 1.04, 1.8, 1.04], ['cyl', INK, 0, 2.4, 0, 1.06, 0.12, 1.06], ['cyl', INK, 0, 0.5, 0, 1.06, 0.12, 1.06]]),
    build([['ball', 0xffd466, 0, 1.5, 0, 3, 3, 3], ['cyl', 0xd9483b, 0, 1.5, 0, 3.02, 0.6, 3.02], ['ball', WHITE, 0, 2.7, 0, 1.2, 0.72, 1.2]]),
    build([['box', 0x7a4cc4, 0, 0.35, 0, 4, 0.7, 2.8], ['box', WHITE, 0.1, 0.35, 0.08, 3.9, 0.5, 2.8], ['box', 0x3b6fc4, 0.2, 1, 0, 3.6, 0.6, 2.6, 0, 0.2], ['box', 0xe8553f, -0.1, 1.55, 0, 3.2, 0.5, 2.4, 0, -0.15]]),
  ],
  kitchen: () => [
    build([['cyl', 0xfff3d6, 0, 1.8, 0, 2.6, 3.4, 2.6], ['cyl', 0xe03e58, 0, 1.9, 0, 2.64, 1.5, 2.64], ['cyl', 0xf26a5c, 0, 3.7, 0, 2.8, 0.5, 2.8], ['ball', WHITE, 0, 1.9, 1.3, 1, 1, 0.14]]),
    build([['soft', 0xf4a9c0, 0, 0.8, 0, 2, 1.6, 2, Math.PI], ['ball', 0xfff3d6, 0, 1.9, 0, 2.5, 1.2, 2.5], ['ball', 0xfff3d6, 0, 2.6, 0, 1.7, 1, 1.7], ['ball', 0xe03e58, 0, 3.3, 0, 0.7, 0.7, 0.7]]),
    build([['box', 0x5bb7e8, 0, 1.9, 0, 2, 3.8, 2], ['box', WHITE, 0, 1.5, 1.01, 2, 1.4, 0.04], ['box', 0x3b8fc4, 0, 4.1, 0, 1.9, 1.3, 0.3, 0.75], ['box', 0x3b8fc4, 0, 4.1, 0, 1.9, 1.3, 0.3, -0.75], ['box', 0x5bb7e8, 0, 4.7, 0, 2, 0.5, 0.2]]),
    build([['cyl', 0xd99a56, 0, 0.3, 0, 2.6, 0.5, 2.6], ['cyl', 0xd99a56, 0.2, 0.8, 0.1, 2.5, 0.5, 2.5], ...[0, 1, 2, 3, 4, 5].map((i): Part => ['ball', 0x5a3320, Math.cos(i * 1.1) * 0.75 + 0.2, 1.08, Math.sin(i * 1.1) * 0.75, 0.36, 0.2, 0.36])]),
  ],
  garden: () => [
    build([['cyl', 0x4d9a3f, 0, 2, 0, 0.26, 4, 0.26], ...[0, 1, 2, 3, 4, 5, 6].map((i): Part => ['ball', 0xff8fb0, Math.cos(i * 0.898) * 0.95, 4.1 + Math.sin(i * 0.898) * 0.95, 0, 0.95, 0.95, 0.3]), ['ball', 0xffd466, 0, 4.1, 0.14, 1.1, 1.1, 0.5], ['ball', 0x5fb04a, 0.6, 1.2, 0, 1.3, 0.2, 0.6, 0, 0, 0.6]]),
    build([['cyl', 0xfff3d6, 0, 1, 0, 0.9, 2, 0.9], ['dome', 0xe8553f, 0, 1.8, 0, 3, 2.6, 3], ['ball', WHITE, -0.6, 2.7, 0.9, 0.6, 0.5, 0.4], ['ball', WHITE, 0.7, 2.4, 1, 0.5, 0.5, 0.3], ['ball', WHITE, 0.1, 3, 0.4, 0.6, 0.3, 0.6]]),
    build([-1.2, -0.6, 0, 0.7, 1.3].map((x, i): Part => ['cone', i % 2 ? 0x4d9a3f : 0x6fc255, x, 1.4 + (i % 3) * 0.3, (i % 2) * 0.5, 0.6, 2.8 + (i % 3) * 0.6, 0.3, 0, 0, -x * 0.16])),
    build([['soft', 0xc9693f, 0, 1.1, 0, 2.4, 2.2, 2.4, Math.PI], ['cyl', 0xdb7e52, 0, 2.2, 0, 2.7, 0.5, 2.7], ['ball', 0x5fb04a, 0, 3.1, 0, 2.6, 2, 2.4], ['ball', 0xffd466, -0.6, 3.8, 0.8, 0.5, 0.5, 0.5], ['ball', 0xffd466, 0.6, 3.5, 1, 0.5, 0.5, 0.5]]),
  ],
  attic: () => [
    build([['box', 0x8a5a3c, 0, 1, 0, 3, 2, 2.2], ['box', 0xa87048, 0, 2.05, 0, 3.1, 0.3, 2.3], ['box', 0xd9b48c, 0, 1.1, 1.12, 0.7, 2, 0.04]]),
    build([['cyl', BRASS, 0, 0.12, 0, 1.4, 0.24, 1.4], ['cyl', BRASS, 0, 2, 0, 0.18, 3.8, 0.18], ['soft', 0xffe9a8, 0, 4.4, 0, 2.6, 1.7, 2.6]]),
    build([['box', 0x5b4a9c, 0, 0.4, 0, 3, 0.8, 2.2], ['box', 0xc0506c, 0.1, 1.1, 0, 2.8, 0.6, 2, 0, 0.2], ['box', 0x3f8f8a, -0.1, 1.7, 0, 2.5, 0.6, 1.9, 0, -0.1], ['cyl', WHITE, 0, 2.5, 0, 0.4, 1, 0.4], ['ball', 0xffc95c, 0, 3.2, 0, 0.3, 0.6, 0.3]]),
    build([['cyl', 0x6b4a34, 0, 1.6, 0, 0.2, 3.2, 0.2], ['cyl', 0x6b4a34, 0, 0.1, 0, 1.6, 0.2, 1.6], ['pill', 0x8f7fd1, 0, 2.6, 0, 2.6, 2.2, 1.8], ['ball', 0x6b4a34, 0, 3.9, 0, 0.6, 0.6, 0.6]]),
  ],
};
