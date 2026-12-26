// Draws a run with three.js. It only reads the run, never changes it.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { MAGNET_TIME, type Happening, type Run } from './game.ts';
import { Gauge } from './gauge.ts';
import { buildHole, type HoleParts } from './holelook.ts';
import { KINDS } from './kinds.ts';
import { Build, model } from './models.ts';
import type { Body } from './physics.ts';
import { len, random } from './random.ts';
import { THEMES } from './themes.ts';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const TILT = 1.02, MAX_BITS = 150;
type Kinded = { mesh: THREE.InstancedMesh; bodies: Body[]; settled: Uint8Array; all: Body[]; colors: Float32Array };
type Bit = { x: number; y: number; z: number; vx: number; vy: number; vz: number; size: number; life: number; all: number; heavy: number };

export class View {
  gl: THREE.WebGLRenderer; canvas: HTMLCanvasElement;
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(34, 1, 2, 120);
  lost = false; quality = 2; onLost = () => {}; onBack = () => {};
  private run!: Run; private look!: HoleParts; private lookId = '';
  private groups: Kinded[] = []; private place = new Map<Body, [Kinded, number]>();
  private stuff: { dispose(): void }[] = [];
  private holeAt = { value: new THREE.Vector3(0, 0, 0.7) }; private deep = { value: new THREE.Color() }; private depth = { value: 3 };
  private sun = new THREE.DirectionalLight(); private fill = new THREE.HemisphereLight();
  private bits: Bit[] = []; private bitMesh!: THREE.InstancedMesh; private nextBit = 0;
  private wave!: THREE.Mesh; private waveT = 1; private warn: { mesh: THREE.InstancedMesh; bodies: Body[] } | null = null;
  private gates: { all: THREE.Group; down: number }[] = []; private flows: { tex: THREE.Texture; speed: number }[] = [];
  private pointer!: THREE.Mesh;
  private camX = 0; private camZ = 0; private wide = 8.5; private shake = 0; private pulse = 0; private t = 0; private crumb = 0;
  private bites = new Gauge(15); private pulling = new Gauge(20); private shield = new Gauge(8); private inward = false; private peak = MAGNET_TIME;
  private look2 = 0; private rustle = 0;
  private rattles = new Map<Body, number>(); private slow = 0; private frames = 0; private spent = 0;
  private shared = new Map<string, THREE.BufferGeometry>();
  private itemMat: THREE.MeshLambertMaterial;
  /** Where the camera looks from the hole; the title screen moves this. */
  zoom = 1; lift = 0; shift = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = THREE.PCFShadowMap;
    this.gl.info.autoReset = true;
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; this.onLost(); });
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; if (this.run) this.load(this.run, this.lookId); this.onBack(); });
    this.sun.castShadow = true; this.sun.shadow.mapSize.setScalar(innerWidth > 700 ? 2048 : 1024); this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.03; this.sun.shadow.radius = 3; this.sun.shadow.intensity = 0.55;
    this.scene.add(this.sun, this.sun.target, this.fill);
    // Things grow dark as they sink into the hole.
    this.itemMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.itemMat.onBeforeCompile = s => {
      s.uniforms.uDeep = this.deep; s.uniforms.uDepth = this.depth;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHigh;').replace('#include <project_vertex>', `#include <project_vertex>
        vec4 hp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          hp = instanceMatrix * hp;
        #endif
        vHigh = (modelMatrix * hp).y;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHigh; uniform vec3 uDeep; uniform float uDepth;')
        .replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, uDeep, smoothstep(0.0, 1.0, -vHigh / uDepth) * 0.92);\n#include <opaque_fragment>');
    };
    const bit = new THREE.IcosahedronGeometry(1, 0);
    this.bitMesh = new THREE.InstancedMesh(bit, new THREE.MeshLambertMaterial(), MAX_BITS);
    this.bitMesh.frustumCulled = false; this.bitMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < MAX_BITS; i++) { this.bits.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 0, life: 0, all: 1, heavy: 1 }); this.bitMesh.setColorAt(i, new THREE.Color('#fff')); }
    this.wave = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff6e2', transparent: true, depthWrite: false }));
    this.wave.position.y = 0.06; this.wave.renderOrder = 5;
    const arrow = new THREE.Shape([[0, 0.32], [0.3, -0.12], [0, 0.02], [-0.3, -0.12]].map(([a, b]) => new THREE.Vector2(a, b)));
    this.pointer = new THREE.Mesh(new THREE.ShapeGeometry(arrow).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthTest: false }));
    this.pointer.renderOrder = 6;
    this.scene.add(this.bitMesh, this.wave, this.pointer, this.bites.mesh, this.pulling.mesh, this.shield.mesh);
    this.resize();
  }

  /** Leaves out the part of a flat surface that is over the hole. Not for an InstancedMesh: it does not know where each copy stands. */
  private holed<T extends THREE.Material>(m: T) {
    m.onBeforeCompile = s => {
      s.uniforms.uHole = this.holeAt;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpot;').replace('#include <project_vertex>', '#include <project_vertex>\nvSpot = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpot; uniform vec3 uHole;').replace('#include <clipping_planes_fragment>', 'if (vSpot.y < 0.3 && distance(vSpot.xz, uHole.xy) < uHole.z) discard;\n#include <clipping_planes_fragment>');
    };
    m.customProgramCacheKey = () => 'holed'; return m;
  }
  /** Materials are kept from stage to stage: making them afresh means compiling shaders again, which costs time and a lot of memory. */
  private mats = new Map<string, THREE.Material>();
  private mat<T extends THREE.Material>(key: string, make: () => T) { let m = this.mats.get(key); if (!m) this.mats.set(key, m = make()); return m as T; }
  private keep<T extends { dispose(): void }>(x: T) { this.stuff.push(x); return x; }
  private texture(canvas: HTMLCanvasElement, rx: number, ry: number) {
    const t = this.keep(new THREE.CanvasTexture(canvas));
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  /** The two ground pictures of a place. Those of the last two places are kept: all eight would be 46 MB. */
  private grounds = new Map<string, THREE.CanvasTexture>();
  private ground(key: string, make: () => HTMLCanvasElement, rx: number, ry: number) {
    let t = this.grounds.get(key);
    if (!t) { t = new THREE.CanvasTexture(make()); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; this.grounds.set(key, t); }
    this.grounds.delete(key); this.grounds.set(key, t); // newest last
    for (const [k, old] of this.grounds) { if (this.grounds.size <= 4) break; this.grounds.delete(k); old.dispose(); const e = old.image as HTMLCanvasElement; e.width = e.height = 0; }
    t.repeat.set(rx, ry); return t;
  }
  /** Shapes are kept from stage to stage too. All of them together are only a few megabytes. */
  private kept(key: string, make: () => THREE.BufferGeometry) { let g = this.shared.get(key); if (!g) this.shared.set(key, g = make()); return g; }
  private geometry(id: string) { return this.kept(id, () => model(id)); }
  private stage = new THREE.Group();

  resize() {
    const w = innerWidth, h = innerHeight;
    // A large laptop window at the full 2x took 500 MB, so there the dots are capped.
    this.gl.setPixelRatio(Math.min(devicePixelRatio, this.quality, Math.max(1, Math.sqrt(3.2e6 / (w * h))))); this.gl.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }

  load(run: Run, holeId: string) {
    this.unload();
    this.run = run;
    const s = run.stage, th = THEMES[s.theme], g = this.stage = new THREE.Group();
    this.scene.add(g); this.scene.background = new THREE.Color(th.sky); this.scene.fog = new THREE.Fog(th.sky, 34, 70);
    this.sun.color.set(th.sun); this.sun.intensity = th.sunPower; this.fill.color.set(th.fill); this.fill.groundColor.set(th.floor); this.fill.intensity = th.fillPower;
    const outer = this.ground(s.theme + ' outer', th.outer, (s.w + 60) / th.outerSize, (s.d + 60) / th.outerSize), inner = this.ground(s.theme + ' inner', th.inner, s.w / th.innerSize, s.d / th.innerSize);
    const flat = (w: number, d: number, y: number, mat: THREE.Material, x = 0, z = 0) => { const m = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2)), mat); m.position.set(x, y, z); m.receiveShadow = true; g.add(m); return m; };
    for (const [k, t] of [['outer', outer], ['inner', inner]] as const) { const m = this.mats.get(`${s.theme} ${k}`) as THREE.MeshLambertMaterial | undefined; if (m) m.map = t; }
    flat(s.w + 60, s.d + 60, -0.004, this.mat(s.theme + ' outer', () => this.holed(new THREE.MeshLambertMaterial({ map: outer }))));
    flat(s.w + 0.5, s.d + 0.5, 0.004, this.mat(s.theme + ' edge', () => this.holed(new THREE.MeshLambertMaterial({ color: th.edge, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }))));
    flat(s.w, s.d, 0.008, this.mat(s.theme + ' inner', () => this.holed(new THREE.MeshLambertMaterial({ map: inner, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }))));
    for (const c of s.currents) {
      const along = Math.abs(c.fz) > Math.abs(c.fx), w = c.x1 - c.x0, d = c.z1 - c.z0;
      const e = document.createElement('canvas'); e.width = e.height = 128; const x = e.getContext('2d')!;
      x.fillStyle = 'rgba(42,140,190,.55)'; x.fillRect(0, 0, 128, 128);
      x.translate(64, 64); x.rotate(Math.atan2(c.fz, c.fx)); x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 11; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(-10, -26); x.lineTo(16, 0); x.lineTo(-10, 26); x.stroke();
      const t = this.texture(e, Math.max(1, Math.round(w / 1.7)), Math.max(1, Math.round(d / 1.7)));
      const water = this.mat('flow ' + this.flows.length, () => this.holed(new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }))); water.map = t;
      flat(w, d, 0.014, water, (c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2);
      this.flows.push({ tex: t, speed: (along ? c.fz : -c.fx) / 1.7 });
    }
    // Painted ground: ponds, beds, rugs, ice. They tell you what kind of corner you are in.
    const patch = (key: string, color: string, power: number, x: number, z: number, w: number, d: number, round: boolean, k: number) => {
      const pts: THREE.Vector2[] = [], a = w / 2 - k, b = d / 2 - k; if (round) for (let i = 0; i < 44; i++) { const t = i / 44 * Math.PI * 2, o = 1 + Math.sin(t * 3 + x) * 0.03 + Math.sin(t * 5 + z) * 0.02; pts.push(new THREE.Vector2(Math.cos(t) * a * o, Math.sin(t) * b * o)); }
      const geo = this.keep((round ? new THREE.ShapeGeometry(new THREE.Shape(pts)) : new THREE.PlaneGeometry(a * 2, b * 2)).rotateX(-Math.PI / 2));
      const m = new THREE.Mesh(geo, this.mat(`patch ${key} ${power}`, () => this.holed(new THREE.MeshLambertMaterial({ color, polygonOffset: true, polygonOffsetFactor: -power, polygonOffsetUnits: -power * 2 }))));
      m.position.set(x, 0.008 + power * 0.001, z); m.receiveShadow = true; m.renderOrder = power - 2; g.add(m);
    };
    const FLOORS: Record<string, [rim: string, inner: string]> = { water: ['#d9e8c4', '#6cc3dc'], soil: ['#8a6240', '#a3774e'], sand: ['#d9c08c', '#ecd9a8'], stone: ['#a9a6b0', '#c4c1c8'], rug: ['#ffe3a1', '#b85c6e'], snow: ['#dbe9f7', '#eaf3fc'], grass: ['#86ba62', '#8fc36b'], ice: ['#f4fbff', '#a9dcf2'] };
    for (const f of [...s.floors ?? [], ...(s.ice ?? []).map(p => ({ look: 'ice', x: p.x, z: p.z, w: p.r * 2, d: p.r * 2, round: true }))]) { const [rim, inner] = FLOORS[f.look]; patch(f.look + ' rim', rim, 3, f.x, f.z, f.w, f.d, f.round, 0); patch(f.look, inner, 4, f.x, f.z, f.w, f.d, f.round, 0.28); }
    for (const p of s.puddles) {
      const rnd = random(Math.round(p.x * 100) + 7), wob = [rnd() * 6, rnd() * 6], pts: THREE.Vector2[] = [];
      for (let i = 0; i < 48; i++) { const t = i / 48 * Math.PI * 2, r = p.r * (0.97 + Math.sin(t * 3 + wob[0]) * 0.05 + Math.sin(t * 5 + wob[1]) * 0.03); pts.push(new THREE.Vector2(Math.cos(t) * r, Math.sin(t) * r)); }
      const blob = (k: number, color: string, y: number, o: number, power: number) => { const m = new THREE.Mesh(this.keep(new THREE.ShapeGeometry(new THREE.Shape(pts.map(v => v.clone().multiplyScalar(k)))).rotateX(-Math.PI / 2)), this.mat('syrup ' + color, () => this.holed(new THREE.MeshPhongMaterial({ color, transparent: true, opacity: o, shininess: 60, specular: '#5a3a14', depthWrite: false, polygonOffset: true, polygonOffsetFactor: -power, polygonOffsetUnits: -power * 2 })))); m.position.set(p.x, y, p.z); m.receiveShadow = true; m.renderOrder = power; g.add(m); };
      blob(1, '#a85a12', 0.012, 0.8, 3); blob(0.93, '#e0912a', 0.016, 0.85, 4);
    }
    // Walls and gates
    const lit = this.mat('lit', () => new THREE.MeshLambertMaterial({ vertexColors: true }));
    const solid = (b: Build) => { const m = new THREE.Mesh(this.keep(b.done()), lit); m.castShadow = m.receiveShadow = true; return m; };
    for (const r of s.walls) {
      const x0 = Math.max(r.x0, -s.w / 2 - 0.2), x1 = Math.min(r.x1, s.w / 2 + 0.2), w = x1 - x0, d = r.z1 - r.z0;
      // Wall sizes repeat, so the shapes are kept: made afresh each time they piled up by a megabyte a stage.
      const m = new THREE.Mesh(this.kept(`${s.theme} wall ${w.toFixed(2)} ${d.toFixed(2)}`, () => { const b = new Build();
      b.put(new RoundedBoxGeometry(w, 0.75, d, 2, 0.16), th.wall[0], [0, 0.375, 0]);
      const long = Math.max(w, d), n = Math.max(1, Math.round(long / 1.6));
      if (th.wallLook) for (let i = 0; i < n; i++) {
        const o = (i + 0.5) / n * long - long / 2, x = w > d ? o : 0, z = w > d ? 0 : o, e = long / n;
        if (th.wallLook === 'hedge') b.ball(th.wall[1], 0.5, x, 0.72, z, [w > d ? e * 1.05 : 0.95, 0.62, w > d ? 0.95 : e * 1.05], [0, 0, 0], 8).ball(['#ff9fb5', '#ffffff', '#ffd45e'][i % 3], 0.1, x + 0.25, 0.98, z + 0.2, [1, 0.7, 1], [0, 0, 0], 6);
        else if (th.wallLook === 'snow') b.ball(th.wall[i % 2], 0.52, x, 0.7, z, [w > d ? e * 1.1 : 0.95, 0.5, w > d ? 0.95 : e * 1.1], [0, 0, 0], 8);
        else b.box(['#4a7fc4', '#d98a4a', '#7d5a8c', '#5f8f8a'][i % 4], w > d ? e * 0.7 : w * 0.7, 0.3, w > d ? d * 0.7 : e * 0.7, x, 0.72, z, [0, 0, 0], 0.08);
      }
      else if (s.theme === 'kitchen') { b.box(th.wall[1], w - 0.3, 0.02, 0.1, 0, 0.75, 0.25).box(th.wall[1], w - 0.3, 0.02, 0.1, 0, 0.75, -0.25); }
      else for (let i = 0; i < n; i++) { const o = (i + 0.5) / n * long - long / 2; if (s.theme === 'market') b.box(th.wall[1], w > d ? 0.22 : w + 0.12, 1.05, w > d ? d + 0.12 : 0.22, w > d ? o : 0, 0, w > d ? 0 : o).ball('#f2b63c', 0.15, w > d ? o : 0, 1.12, w > d ? 0 : o, [1, 1, 1], [0, 0, 0], 8); else b.box(i % 2 ? '#b8b5b0' : '#9b9894', w > d ? long / n - 0.08 : w * 0.92, 0.12, w > d ? d * 0.92 : long / n - 0.08, w > d ? o : 0, 0.7, w > d ? 0 : o); }
      return b.done(); }), lit); m.castShadow = m.receiveShadow = true; m.position.set((x0 + x1) / 2, 0, (r.z0 + r.z1) / 2); g.add(m);
    }
    for (const q of s.gates) {
      const w = q.x1 - q.x0, d = q.z1 - q.z0, b = new Build(), n = Math.max(3, Math.round(w / 0.6)), all = new THREE.Group();
      for (let i = 0; i < n; i++) b.box(i % 2 ? '#fff6e2' : '#f2a033', w / n, 0.95, d, (i + 0.5) / n * w - w / 2, 0, 0, [0, 0, 0], 0.03);
      const e = document.createElement('canvas'); e.width = e.height = 160; const x = e.getContext('2d')!;
      x.fillStyle = '#2a2440'; x.beginPath(); x.arc(80, 80, 76, 0, 7); x.fill(); x.lineWidth = 10; x.strokeStyle = '#fff6e2'; x.stroke(); x.fillStyle = '#fff'; x.font = '800 92px ui-rounded, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(q.size), 80, 86);
      const sign = new THREE.Sprite(this.keep(new THREE.SpriteMaterial({ map: this.texture(e, 1, 1), depthTest: false }))); sign.scale.setScalar(1.5); sign.position.y = 1.35; sign.renderOrder = 7;
      all.add(solid(b), sign); all.position.set((q.x0 + q.x1) / 2, 0, (q.z0 + q.z1) / 2); g.add(all); this.gates.push({ all, down: 0 });
      if (run.open[this.gates.length - 1]) all.visible = false;
    }
    // Things around the edge, too far out for the hole to reach
    const rnd = random(s.w * 1000 + s.d), kinds = th.props.map((f, i) => this.kept(`${s.theme} prop ${i}`, () => { const b = new Build(); f(b); return b.done(); })), spots: THREE.Matrix4[][] = kinds.map(() => []);
    const put = (x: number, z: number) => spots[Math.floor(rnd() * kinds.length)].push(new THREE.Matrix4().compose(new THREE.Vector3(x + rnd(), 0, z + rnd()), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (rnd() - 0.5) * 1.4), new THREE.Vector3().setScalar(0.9 + rnd() * 0.35)));
    for (let z = -s.d / 2 - 4; z < s.d / 2 + 4; z += th.propGap) { put(-s.w / 2 - 5.2, z); put(s.w / 2 + 4.2, z); }
    for (let x = -s.w / 2; x < s.w / 2; x += th.propGap) put(x, -s.d / 2 - 5.4);
    kinds.forEach((geo, i) => { if (!spots[i].length) return; const m = this.keep(new THREE.InstancedMesh(geo, lit, spots[i].length)); spots[i].forEach((k, j) => m.setMatrixAt(j, k)); m.castShadow = true; m.computeBoundingSphere(); g.add(m); });
    // The things themselves
    const by = new Map<string, Body[]>(), tint = new THREE.Color();
    for (const b of run.world.bodies) { const l = by.get(b.kind.id) ?? []; l.push(b); by.set(b.kind.id, l); }
    for (const [id, bodies] of by) {
      const mesh = this.keep(new THREE.InstancedMesh(this.geometry(id), this.itemMat, bodies.length));
      mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const k: Kinded = { mesh, bodies, settled: new Uint8Array(bodies.length), all: bodies, colors: new Float32Array(0) };
      bodies.forEach((b, i) => { this.place.set(b, [k, i]); if (id === 'bomb') tint.set('#fff'); else tint.setHSL(rnd(), 0.5, 0.93 + rnd() * 0.05); mesh.setColorAt(i, tint); });
      if (s.search) k.colors = (mesh.instanceColor!.array as Float32Array).slice();
      this.groups.push(k); g.add(mesh);
    }
    const bombs = by.get('bomb');
    if (bombs) {
      const geo = this.keep(new THREE.BufferGeometry()), pos: number[] = [], col: number[] = [], n = 48;
      for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, c = Math.floor(i / 4) % 2 ? [1, 1, 1] : [1, 0.12, 0.08], p = (t: number, r: number) => pos.push(Math.cos(t) * r, 0, Math.sin(t) * r); p(a, 0.62); p(b, 0.62); p(b, 0.8); p(a, 0.62); p(b, 0.8); p(a, 0.8); for (let j = 0; j < 6; j++) col.push(...c); }
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      // Not `holed`: that ignores where each copy stands, so every ring vanished while the hole crossed the middle of the board. A warning should stay whole anyway.
      const mesh = this.keep(new THREE.InstancedMesh(geo, this.mat('warn', () => new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 })), bombs.length));
      mesh.frustumCulled = false; mesh.renderOrder = 4.5; /* above syrup, which is 4 */ g.add(mesh); this.warn = { mesh, bodies: bombs };
    }
    this.wear(holeId);
    this.camX = run.hole.x; this.camZ = run.hole.z; this.wide = this.width(); this.shake = 0; this.waveT = 1; this.rattles.clear();
    for (const b of this.bits) b.life = 0;
    this.inward = false; this.look2 = 0; for (const o of [this.bites, this.pulling, this.shield]) o.hide();
    if (s.search) this.cull(run.hole.x, run.hole.z);
    this.write(1, true);
  }
  wear(id: string) {
    if (this.look && this.lookId === id) return;
    if (this.look) { this.scene.remove(this.look.all); this.look.free(); }
    this.lookId = id; this.look = buildHole(id); this.deep.value.copy(this.look.deep); this.scene.add(this.look.all);
  }
  private unload() {
    this.scene.remove(this.stage);
    for (const x of this.stuff) x.dispose();
    this.stuff = []; this.groups = []; this.place.clear(); this.gates = []; this.flows = []; this.warn = null;
  }
  private width() { return (8.4 + 3.5 * (this.run.hole.r - 0.7)) * this.zoom * (1 + (this.run.perk.wide ?? 0)); }

  /** On a big map only the things in and just around the picture are handed to the graphics chip. */
  private cull(x: number, z: number) {
    const tall = this.camera.aspect < 0.8, seen = tall ? this.wide : this.wide * Math.max(1, this.camera.aspect * 1.2), sx = seen * 0.72 + 3, up = seen / this.camera.aspect * 0.85 + 4, down = seen / this.camera.aspect * 0.6 + 5;
    for (const k of this.groups) {
      const near = k.all.filter(b => !b.gone && Math.abs(b.x - x) < sx && b.z > z - up && b.z < z + down);
      if (near.length === k.bodies.length && near.every((b, i) => b === k.bodies[i])) continue;
      for (const b of k.bodies) this.place.delete(b);
      k.bodies = near; k.settled.fill(0); k.mesh.count = near.length; k.mesh.visible = near.length > 0;
      const c = k.mesh.instanceColor!.array as Float32Array;
      near.forEach((b, i) => { this.place.set(b, [k, i]); const o = k.all.indexOf(b) * 3; c[i * 3] = k.colors[o]; c[i * 3 + 1] = k.colors[o + 1]; c[i * 3 + 2] = k.colors[o + 2]; });
      k.mesh.instanceColor!.needsUpdate = true;
    }
  }
  /** Moves every drawn thing to where the rules say it is. */
  private write(alpha: number, all = false) {
    for (const k of this.groups) {
      const a = k.mesh.instanceMatrix.array as Float32Array; let changed = false;
      for (let i = 0; i < k.bodies.length; i++) {
        const b = k.bodies[i], moving = b.awake || b.falling || !!b.path || this.rattles.has(b);
        if (!all && !moving && k.settled[i]) continue;
        k.settled[i] = moving ? 0 : 1; changed = true;
        const o = i * 16;
        if (b.gone) { a.fill(0, o, o + 16); a[o + 15] = 1; continue; }
        let s = 1, y = b.oy + (b.y - b.oy) * alpha, x = b.ox + (b.x - b.ox) * alpha, z = b.oz + (b.z - b.oz) * alpha;
        if (b.falling) s = Math.max(0.62, Math.min(1, 1 + y * 0.12));
        if (b.path && !calm.matches) y += Math.abs(Math.sin(this.t * 7 + i * 1.3)) * 0.09;
        const r = this.rattles.get(b);
        if (r) { const w = r * 0.07; x += Math.sin(this.t * 46) * w; z += Math.cos(this.t * 39) * w; }
        const m = b.m;
        a[o] = m[0] * s; a[o + 1] = m[3] * s; a[o + 2] = m[6] * s; a[o + 4] = m[1] * s; a[o + 5] = m[4] * s; a[o + 6] = m[7] * s; a[o + 8] = m[2] * s; a[o + 9] = m[5] * s; a[o + 10] = m[8] * s;
        a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1;
      }
      if (changed) k.mesh.instanceMatrix.needsUpdate = true;
    }
    if (this.warn) {
      const { mesh, bodies } = this.warn, a = mesh.instanceMatrix.array as Float32Array, beat = calm.matches ? 1 : 1 + Math.sin(this.t * 5) * 0.08;
      bodies.forEach((b, i) => { const o = i * 16; a.fill(0, o, o + 16); a[o + 15] = 1; if (b.gone || b.falling) return; a[o] = a[o + 10] = beat; a[o + 5] = 1; a[o + 12] = b.ox + (b.x - b.ox) * alpha; a[o + 13] = Math.max(0.02, b.y - b.up + 0.02); a[o + 14] = b.oz + (b.z - b.oz) * alpha; });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  happen(h: Happening) {
    const hole = this.run.hole;
    if (h.t === 'eat') { this.pulse = Math.min(1, this.pulse + 0.35 + KINDS[h.id].size * 0.08); this.burst(3 + KINDS[h.id].size, this.look.trail, 2 + KINDS[h.id].size * 0.3, 0.05 + KINDS[h.id].size * 0.008); if (KINDS[h.id].size >= 4) this.shake = Math.max(this.shake, 0.12); }
    if (h.t === 'bomb') { this.shake = 0.5; this.pulse = 1; this.burst(34, ['#ff9d2e', '#ffd45e', '#4a4152', '#ff5a3c'].map(c => new THREE.Color(c)), 6, 0.13); this.waveT = 0; (this.wave.material as THREE.MeshBasicMaterial).color.set(h.forgiven ? '#fff6e2' : '#ff5a3c'); }
    if (h.t === 'grow') { this.waveT = 0; this.pulse = 1; (this.wave.material as THREE.MeshBasicMaterial).color.set('#fff6e2'); this.burst(18, this.look.trail, 4.4, 0.08); }
    if (h.t === 'blocked') this.rattles.set(h.body, 1);
    if (h.t === 'gate') this.gates[h.index].down = 0.001;
    if (h.t === 'magnet') { this.waveT = 0; (this.wave.material as THREE.MeshBasicMaterial).color.set('#ff8a80'); }
    if (h.t === 'surge') { this.waveT = 0; this.inward = true; (this.wave.material as THREE.MeshBasicMaterial).color.set('#ffd45e'); this.burst(20, ['#ffe07a', '#ff8a5c', '#fff6e2'].map(c => new THREE.Color(c)), 4, 0.08); this.peak = this.run.magnet; }
    else if (h.t === 'bomb' || h.t === 'grow' || h.t === 'magnet') this.inward = false;
    if (h.t === 'magnet') this.peak = MAGNET_TIME;
    if (h.t === 'done' && h.won) { const c = ['#ffd45e', '#ff8fab', '#7fd6e0', '#8cc152', '#fff6e2'].map(k => new THREE.Color(k)); for (let i = 0; i < 3; i++) this.burst(26, c, 5 + i * 2, 0.1, 0.55); }
    void hole;
  }
  private burst(n: number, colors: THREE.Color[], speed: number, size: number, heavy = 1) {
    if (calm.matches) n = Math.ceil(n / 4);
    const { x, z, r } = this.run.hole;
    for (let i = 0; i < n; i++) { const t = Math.random() * 6.283; this.bit(x + Math.cos(t) * r, 0.05, z + Math.sin(t) * r, Math.cos(t) * speed * (0.2 + Math.random() * 0.5), speed * (0.6 + Math.random() * 0.6), Math.sin(t) * speed * (0.2 + Math.random() * 0.5), size * (0.6 + Math.random() * 0.8), 0.5 + Math.random() * 0.5 / heavy, heavy, colors[Math.floor(Math.random() * colors.length)]); }
  }
  private bit(x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number, life: number, heavy: number, color: THREE.Color) {
    const i = this.nextBit = (this.nextBit + 1) % MAX_BITS; Object.assign(this.bits[i], { x, y, z, vx, vy, vz, size, life, all: life, heavy });
    this.bitMesh.setColorAt(i, color); this.bitMesh.instanceColor!.needsUpdate = true;
  }

  /** dt: seconds since the last picture. alpha: how far between two steps of the rules we are. */
  frame(dt: number, alpha: number) {
    if (this.lost || !this.run) return;
    const { run } = this, h = run.hole, dtc = Math.min(dt, 0.05), quiet = calm.matches;
    this.t += dtc;
    const x = run.ox + (h.x - run.ox) * alpha, z = run.oz + (h.z - run.oz) * alpha;
    for (const [b, v] of this.rattles) if (v - dtc * 2 <= 0) { this.rattles.delete(b); const p = this.place.get(b); if (p) p[0].settled[p[1]] = 0; } else this.rattles.set(b, v - dtc * 2);
    if (run.stage.search && (this.look2 -= dtc) < 0) { this.look2 = 0.2; this.cull(x, z); }
    // Whatever has something inside gives itself away with a little shake.
    if ((this.rustle -= dtc) < 0) { this.rustle = 2.4; if (!run.over) for (const b of run.world.bodies) if (b.holds && !b.gone && run.wanted(b) && len(b.x - x, b.z - z) < 18) this.rattles.set(b, 1); }
    this.write(alpha);
    // The hole itself
    this.pulse = Math.max(0, this.pulse - dtc * 5);
    const beat = 1 + (quiet ? 0 : Math.sin(this.pulse * Math.PI) * 0.06), r = h.r;
    const deep = this.depth.value = 1.9 + r * 0.9;
    this.holeAt.value.set(x, z, r);
    this.look.all.position.set(x, 0, z); this.look.all.scale.set(r, r, r);
    for (const m of this.look.all.children) if (m !== this.look.inside && m !== this.look.floor) m.scale.set(beat, 1, beat);
    this.look.inside.scale.y = this.look.floor.scale.y = deep / r; this.look.inside.position.y = 0.01 / r;
    if (this.look.spin && !quiet) this.look.inside.rotation.y = this.look.floor.rotation.y = this.t * this.look.spin;
    const going = len(h.vx, h.vz);
    if (going > 1.5 && !quiet && (this.crumb -= dtc * going) < 0) { this.crumb = 0.55; const t = Math.atan2(-h.vz, -h.vx) + (Math.random() - 0.5) * 1.6, c = this.look.trail; this.bit(x + Math.cos(t) * r * 1.1, 0.06, z + Math.sin(t) * r * 1.1, 0, 0.7 + Math.random() * 0.5, 0, 0.035 + Math.random() * 0.035, 0.7, 0.12, c[Math.floor(Math.random() * c.length)]); }
    this.waveT = Math.min(1, this.waveT + dtc * 1.9); this.wave.visible = this.waveT < 1;
    if (this.wave.visible) { this.wave.position.set(x, 0.06, z); this.wave.scale.setScalar(r * (this.inward ? 3.6 - this.waveT * 2.5 : 1.1 + this.waveT * 1.7)); (this.wave.material as THREE.MeshBasicMaterial).opacity = (1 - this.waveT) * 0.8; }
    this.rings(x, z, r);
    // Crumbs and sparks
    const a = this.bitMesh.instanceMatrix.array as Float32Array;
    this.bits.forEach((b, i) => {
      const o = i * 16; a.fill(0, o, o + 16); a[o + 15] = 1;
      if (b.life <= 0) return;
      b.life -= dtc; b.vy -= 11 * b.heavy * dtc; b.x += b.vx * dtc; b.y += b.vy * dtc; b.z += b.vz * dtc;
      if (b.y < 0.03 && b.vy < 0 && len(b.x - x, b.z - z) > r) { b.y = 0.03; b.vy *= -0.35; b.vx *= 0.7; b.vz *= 0.7; }
      const s = b.size * Math.min(1, b.life / b.all * 2.2); a[o] = a[o + 5] = a[o + 10] = Math.max(0, s); a[o + 12] = b.x; a[o + 13] = b.y; a[o + 14] = b.z;
    });
    this.bitMesh.instanceMatrix.needsUpdate = true;
    this.gates.forEach(g => { if (g.down > 0 && g.all.visible) { g.down = Math.min(1, g.down + dtc * 1.4); g.all.position.y = -g.down * g.down * 1.6; g.all.children[1].scale.setScalar(1.5 * (1 - g.down)); if (g.down >= 1) g.all.visible = false; } });
    if (!quiet) for (const f of this.flows) f.tex.offset[Math.abs(f.speed) && f.tex.repeat.x < f.tex.repeat.y ? 'y' : 'x'] = (this.t * f.speed * 0.5) % 1;
    // Camera
    this.wide += (this.width() - this.wide) * (1 - Math.exp(-dtc * 2.6));
    const tall = this.camera.aspect < 0.8, seen = tall ? this.wide : this.wide * Math.max(1, this.camera.aspect * 1.2);
    this.camX = x; this.camZ = z; // the hole never leaves the middle: the ground moves instead
    this.shake = Math.max(0, this.shake - dtc);
    const far = seen / 2 / (Math.tan(this.camera.fov * Math.PI / 360) * this.camera.aspect), jx = quiet ? 0 : Math.sin(this.t * 71) * this.shake * 0.5, jz = quiet ? 0 : Math.cos(this.t * 83) * this.shake * 0.5;
    this.camera.position.set(this.camX + jx + this.shift, Math.sin(TILT) * far, this.camZ + Math.cos(TILT) * far + jz + this.lift);
    this.camera.lookAt(this.camX + jx + this.shift, 0, this.camZ + jz + this.lift);
    const fog = this.scene.fog as THREE.Fog; fog.near = far * 1.25; fog.far = far * 2.4;
    // The light follows in whole shadow-dots, so shadows do not shimmer.
    const span = Math.max(seen, seen / this.camera.aspect) * 0.62, cam = this.sun.shadow.camera, dot = span * 2 / 1024;
    if (Math.abs(cam.right - span) > 0.4) { cam.left = cam.bottom = -span; cam.right = cam.top = span; cam.near = 1; cam.far = 70; cam.updateProjectionMatrix(); }
    const lx = Math.round(this.camX / dot) * dot, lz = Math.round((this.camZ + this.lift) / dot) * dot;
    this.sun.target.position.set(lx, 0, lz); this.sun.position.set(lx - 9, 26, lz - 6);
    this.point(x, z, r, seen);
    this.gl.render(this.scene, this.camera);
    this.mind(dt);
  }
  /** Counts worth seeing: bites towards the next pull (exactly `run.bites`), how long a magnet still works, and whether the first bomb is still harmless. */
  private rings(x: number, z: number, r: number) {
    const { run } = this, of = run.perk.surge ?? 0, n = run.bites, soon = of > 0 && n >= of - 3; let row = 0;
    if (of && !run.over) { const blink = soon && !calm.matches && Math.sin(this.t * (9 + (n - of + 3) * 4)) > 0; this.bites.show(x, z, r, row++, n, soon ? (blink ? '#fff6e2' : '#ff6a3c') : '#ffd45e', soon ? '#ffb199' : undefined); } else this.bites.hide();
    if (run.magnet > 0 && !run.over) this.pulling.show(x, z, r, row++, Math.ceil(run.magnet / this.peak * 20), '#ff5a4a'); else this.pulling.hide();
    if (run.spare && this.warn && !run.over) this.shield.show(x, z, r, row++, 8, '#fff6e2'); else this.shield.hide();
    this.out = row;
  }
  private out = 0;
  /** When nothing wanted is in sight, an arrow by the rim shows the way to the nearest. */
  private point(x: number, z: number, r: number, seen: number) {
    const { run } = this, aid = run.stage.search ? run.aid : null; let best = 1e9, bx = 0, bz = 0;
    if (aid) { best = 1; bx = aid.x; bz = aid.z; } else if (!run.over && !run.stage.search) for (const b of run.world.bodies) if (!b.gone && !b.falling && run.wanted(b)) { const d = len(b.x - x, b.z - z) + (b.kind.size > run.hole.size ? 60 : 0); if (d < best) { best = d; bx = b.x; bz = b.z; } }
    const far = len(bx - x, bz - z);
    this.pointer.visible = best < 1e9 && (aid ? far > r + 0.5 : (Math.abs(bx - x) > seen * 0.48 || Math.abs(bz - z) > (seen / this.camera.aspect) * 0.5) && far > r + 2);
    if (!this.pointer.visible) return;
    const t = Math.atan2(bx - x, bz - z), d = r * 1.3 + 0.35 + this.out * 0.3 + (calm.matches ? 0 : Math.sin(this.t * 6) * 0.08);
    this.pointer.position.set(x + Math.sin(t) * d, 0.12, z + Math.cos(t) * d); this.pointer.rotation.y = t; this.pointer.scale.setScalar(0.8 + r * 0.5);
  }
  /** If the phone cannot keep up, draw fewer dots, then drop shadows. */
  private mind(dt: number) {
    if (dt > 0.25) return;
    this.frames++; this.spent += dt;
    if (this.spent < 2) return;
    const each = this.spent / this.frames; this.frames = this.spent = 0;
    this.slow = each > 0.0215 ? this.slow + 1 : 0;
    if (this.slow < 2) return;
    this.slow = 0;
    if (this.quality > 1.25) { this.quality = this.quality > 1.5 ? 1.5 : 1.25; this.resize(); }
    else if (this.sun.castShadow) this.sun.castShadow = false;
  }
  /** Where a spot on the ground shows on the screen. */
  /** The spot on the ground under a point of the screen. */
  spotAt(px: number, py: number) {
    const c = this.camera.position, v = new THREE.Vector3(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2, 0.5).unproject(this.camera).sub(c);
    return v.y < -1e-4 ? { x: c.x - v.x / v.y * c.y, z: c.z - v.z / v.y * c.y } : null;
  }
  onScreen(x: number, y: number, z: number) { const v = new THREE.Vector3(x, y, z).project(this.camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; }

  // ---- Small pictures for the cards and lists, drawn once and kept as images
  private pictures = new Map<string, string>();
  picture(id: string, hole = false, size = 168) {
    const key = (hole ? 'hole:' : '') + id, old = this.pictures.get(key);
    if (old) return old;
    if (this.lost) return '';
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 60), sun = new THREE.DirectionalLight('#fff6e4', 2.4); sun.position.set(-3, 7, 5);
    scene.add(sun, new THREE.HemisphereLight('#ffffff', '#d8c8b8', 1.9));
    let free = () => {};
    if (hole) {
      const h = buildHole(id); h.inside.scale.y = h.floor.scale.y = 1.5; scene.add(h.all); free = h.free;
      cam.position.set(0, 5.5, 3.7); cam.lookAt(0, 0, -0.02); cam.fov = 25; cam.updateProjectionMatrix();
    } else {
      const mine = !this.shared.has(id), g = mine ? model(id) : this.shared.get(id)!, m = new THREE.Mesh(g, this.mat('lit', () => new THREE.MeshLambertMaterial({ vertexColors: true }))), k = KINDS[id];
      m.rotation.y = k.w > k.d * 1.5 ? 0.45 : 0.3; scene.add(m); free = () => { if (mine) g.dispose(); };
      const reach = len(k.w, k.h * 0.95, k.d) / 2, far = reach / Math.sin(12 * Math.PI / 180) * 0.94; cam.position.set(0, far * 0.5, far * 0.866); cam.lookAt(0, 0, 0);
    }
    // Drawn into a corner of the game's own canvas, because changing its size would cost tens of megabytes each time.
    const e = document.createElement('canvas'), side = size / this.gl.getPixelRatio(), own = this.gl.domElement; e.width = e.height = size;
    this.gl.setClearColor(0, 0); this.gl.setViewport(0, 0, side, side);
    this.gl.render(scene, cam); e.getContext('2d')!.drawImage(own, 0, own.height - size, size, size, 0, 0, size, size);
    this.gl.setViewport(0, 0, innerWidth, innerHeight);
    const url = e.toDataURL('image/png'); e.width = e.height = 0; free(); this.pictures.set(key, url); return url;
  }
}
