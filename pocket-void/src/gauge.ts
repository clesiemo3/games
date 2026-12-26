// A ring of ticks on the ground around the hole, for things worth counting along with: bites towards the next pull, a magnet running out, a shield.
import * as THREE from 'three';

const ARC = 5; // little steps along each tick
/** Where a ring lies: `row` 0 is right outside the rim, 1 outside that. Thick enough to see round the smallest hole on a phone. */
export const ringAt = (r: number, row: number): [inner: number, outer: number] => { const thick = 0.17 + r * 0.035, inner = r * 1.2 + 0.1 + row * (thick + 0.09); return [inner, inner + thick]; };
export class Gauge {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; private n: number; private r = -1; private shown = '';
  constructor(n: number) {
    this.n = n;
    const verts = (n + 1) * (ARC * 4 + 1) * 2 + 400, g = new THREE.BufferGeometry(), idx: number[] = [];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(verts * 4), 4));
    // First a dark band all the way round, so the ticks stand out on any ground, then the ticks.
    for (let i = 0; i < 96; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    for (let t = 0; t < n; t++) for (let i = 0; i < ARC; i++) { const a = 194 + (t * (ARC + 1) + i) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 }));
    this.mesh.renderOrder = 4.6; this.mesh.frustumCulled = false; this.mesh.visible = false;
  }
  /** full: how many ticks are filled. */
  show(x: number, z: number, r: number, row: number, full: number, on: string, off = '#8d86a8') {
    this.mesh.visible = true; this.mesh.position.set(x, 0.03, z);
    const g = this.mesh.geometry;
    if (Math.abs(r - this.r) > 0.002) {
      this.r = r; const p = g.attributes.position as THREE.BufferAttribute, [a, b] = ringAt(r, row);
      for (let i = 0; i <= 96; i++) { const t = i / 96 * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); p.setXYZ(i * 2, c * (a - 0.035), 0, s * (a - 0.035)); p.setXYZ(i * 2 + 1, c * (b + 0.035), 0, s * (b + 0.035)); }
      const step = Math.PI * 2 / this.n, gap = Math.min(step * 0.3, 0.075 / a);
      for (let t = 0; t < this.n; t++) for (let i = 0; i <= ARC; i++) { const w = -Math.PI / 2 + t * step + gap / 2 + (step - gap) * i / ARC, c = Math.cos(w), s = Math.sin(w), k = 194 + (t * (ARC + 1) + i) * 2; p.setXYZ(k, c * a, 0.004, s * a); p.setXYZ(k + 1, c * b, 0.004, s * b); }
      p.needsUpdate = true;
    }
    const key = `${full}|${on}|${off}`; if (key === this.shown) return; this.shown = key;
    const k = g.attributes.color as THREE.BufferAttribute, dark = new THREE.Color('#2a2440'), yes = new THREE.Color(on), no = new THREE.Color(off);
    for (let i = 0; i < 194; i++) k.setXYZW(i, dark.r, dark.g, dark.b, 0.62);
    for (let t = 0; t < this.n; t++) for (let i = 0; i < (ARC + 1) * 2; i++) { const c = t < full ? yes : no; k.setXYZW(194 + t * (ARC + 1) * 2 + i, c.r, c.g, c.b, t < full ? 1 : 0.42); }
    k.needsUpdate = true;
  }
  hide() { this.mesh.visible = false; }
}
