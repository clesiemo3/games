// Numbers and short words standing in the 3D scene. All drawn from one small picture in a single call.
import * as T from 'three';
const CHARS = '0123456789+−×÷%?★', WORDS = ['SOLDIERS', 'FIRE RATE', 'DAMAGE', 'SPREAD', 'SHOOT IT!', 'MAXED!', 'COINS', 'BOOM', 'SINKING!', 'DOUBLE FIRE', 'SHIELD', 'FREEZE', 'COIN RUSH', 'POPPER', 'SKIP IN', 'MYSTERY'] as const;
export type Word = (typeof WORDS)[number];
type Cell = { u: number; v: number; w: number; h: number; wide: number };
const FONT = "ui-rounded, 'SF Pro Rounded', 'Arial Rounded MT Bold', Nunito, Roboto, 'Helvetica Neue', sans-serif";
const MAX = 260;

export class Glyphs {
  mesh: T.Mesh<T.InstancedBufferGeometry, T.ShaderMaterial>;
  private cells = new Map<string, Cell>();
  private pos = new T.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
  private box = new T.InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
  private uv = new T.InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
  private tint = new T.InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
  private n = 0;
  private c = new T.Color();

  constructor() {
    const canvas = document.createElement('canvas'), W = canvas.width = 1024, H = canvas.height = 1024, g = canvas.getContext('2d')!;
    let x = 4, y = 4;
    const put = (text: string, size: number, key: string) => {
      g.font = `900 ${size}px ${FONT}`;
      const wide = g.measureText(text).width, w = Math.ceil(wide + size * 0.36), h = Math.ceil(size * 1.24);
      if (x + w > W - 4) { x = 4; y += h + 4; }
      g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = size * 0.24;
      g.strokeStyle = '#000'; g.strokeText(text, x + size * 0.18, y + h / 2); g.fillStyle = '#fff'; g.fillText(text, x + size * 0.18, y + h / 2);
      this.cells.set(key, { u: x / W, v: 1 - (y + h) / H, w: w / W, h: h / H, wide: w / h }); x += w + 4;
    };
    for (const c of CHARS) put(c, 96, c);
    x = 4; y += 126;
    for (const w of WORDS) put(w, 48, w);
    const map = new T.CanvasTexture(canvas); map.anisotropy = 4;
    const geo = new T.InstancedBufferGeometry(), quad = new T.PlaneGeometry(1, 1);
    geo.index = quad.index; geo.setAttribute('position', quad.attributes.position!); geo.setAttribute('uv', quad.attributes.uv!);
    for (const [name, a] of [['iPos', this.pos], ['iBox', this.box], ['iUv', this.uv], ['iTint', this.tint]] as const) { a.setUsage(T.DynamicDrawUsage); geo.setAttribute(name, a); }
    this.mesh = new T.Mesh(geo, new T.ShaderMaterial({
      uniforms: { map: { value: map } }, transparent: true, depthTest: false, depthWrite: false,
      vertexShader: `attribute vec3 iPos; attribute vec4 iBox, iUv, iTint; varying vec2 vUv; varying vec4 vTint;
        void main() { vUv = iUv.xy + uv * iUv.zw; vTint = iTint; vec4 p = viewMatrix * vec4(iPos, 1.0); p.xy += iBox.xy + position.xy * iBox.zw; gl_Position = projectionMatrix * p; }`,
      fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying vec4 vTint;
        void main() { vec4 t = texture2D(map, vUv); if (t.a < 0.02) discard; gl_FragColor = vec4(mix(vec3(0.13, 0.1, 0.22), vTint.rgb, t.r), t.a * vTint.a); }`,
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 10;
  }
  begin() { this.n = 0; }
  /** Centred text, `size` units tall. */
  text(text: string, x: number, y: number, z: number, size: number, hex: number, alpha = 1, down = 0) {
    let wide = 0;
    const squeeze = 0.76; // the outline padding overlaps between letters
    for (const ch of text) wide += (this.cells.get(ch)?.wide ?? 0) * size * squeeze;
    let at = -wide / 2;
    for (const ch of text) { const c = this.cells.get(ch); if (!c) continue; const step = c.wide * size * squeeze; this.quad(c, x, y, z, at + step / 2, down, size, hex, alpha); at += step; }
  }
  word(w: Word, x: number, y: number, z: number, size: number, hex: number, alpha = 1, down = 0) { this.quad(this.cells.get(w)!, x, y, z, 0, down, size, hex, alpha); }
  private quad(c: Cell, x: number, y: number, z: number, ox: number, oy: number, size: number, hex: number, alpha: number) {
    if (this.n >= MAX) return;
    const i = this.n++; this.c.setHex(hex, T.LinearSRGBColorSpace);
    this.pos.setXYZ(i, x, y, z); this.box.setXYZW(i, ox, oy, c.wide * size, size); this.uv.setXYZW(i, c.u, c.v, c.w, c.h); this.tint.setXYZW(i, this.c.r, this.c.g, this.c.b, alpha);
  }
  end() { for (const a of [this.pos, this.box, this.uv, this.tint]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * a.itemSize); a.needsUpdate = true; } this.mesh.geometry.instanceCount = this.n; }
}
