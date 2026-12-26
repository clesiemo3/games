// Draws the numbers from sim.ts as toys, using three.js. Everything numerous is one instanced draw call per kind.
import * as T from 'three';
import { BOSSES, ENEMY_IDS, POWER_IDS, ROAD, STEP } from './data.ts';
import type { BossId, EnemyId, PlaceId, PowerId, WeaponId } from './data.ts';
import { squadRadius, isGood, throughGate } from './sim.ts';
import type { Reward, Sim, Standing } from './sim.ts';
import { Glyphs } from './glyphs.ts';
import { LOOKS, empty, groundPicture, roadPicture, stripes } from './places.ts';
import * as M from './models.ts';

const CROWD = 170, BITS = 420, GOLD = 0xffd23f, AURA: Record<PowerId, number> = { double: 0xff6a1f, shield: 0x58c7ff, freeze: 0xc9f2ff, coins: 0xffd23f }, GREEN = 0x9df08a, RED = 0xff6a55;
const noise = (i: number) => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); };
const mat = new T.Matrix4(), quat = new T.Quaternion(), euler = new T.Euler(), at = new T.Vector3(), big = new T.Vector3(), paint = new T.Color();
/** One kind of toy, drawn many times in one go. */
class Herd {
  mesh: T.InstancedMesh; n = 0;
  constructor(shape: T.BufferGeometry, material: T.Material, max: number, scene: T.Object3D, coloured = false) {
    this.mesh = new T.InstancedMesh(shape, material, max);
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); this.mesh.frustumCulled = false; this.mesh.count = 0;
    if (coloured) { this.mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3); this.mesh.instanceColor.setUsage(T.DynamicDrawUsage); }
    scene.add(this.mesh);
  }
  put(x: number, y: number, z: number, sx: number, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
    if (this.n >= this.mesh.instanceMatrix.count) return;
    this.mesh.setMatrixAt(this.n++, mat.compose(at.set(x, y, z), quat.setFromEuler(euler.set(rx, ry, rz)), big.set(sx, sy, sz)));
  }
  /** Colour of the one just added. Above 1 is brighter than painted: used for the flash when hit. */
  tint(r: number, g = r, b = r) { this.mesh.instanceColor!.setXYZ(this.n - 1, r, g, b); }
  end() {
    const m = this.mesh; m.count = this.n; m.visible = this.n > 0;
    if (this.n) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, this.n * 16); m.instanceMatrix.needsUpdate = true; if (m.instanceColor) { m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, this.n * 3); m.instanceColor.needsUpdate = true; } }
    this.n = 0;
  }
  dispose() { this.mesh.geometry.dispose(); this.mesh.dispose(); this.mesh.removeFromParent(); }
}
type Bit = { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; full: number; size: number; r: number; g: number; b: number; spin: number; flat: boolean };
type Note = { text: string; word?: Parameters<Glyphs['word']>[0]; x: number; y: number; z: number; t: number; hex: number; size: number };
/** Gate colours: at rest, and brighter for the one you are lined up with. */
const GATE = { both: [0x7a3fd0, 0x9a4dff], best: [0xf2a91c, 0xffb400], good: [0x1f8fe0, 0x0a9dff], bad: [0xe0342c, 0xff2a20], gift: [0xd0428c, 0xff4fa8] };
type Arch = { group: T.Group; panel: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial> };

export class View {
  renderer: T.WebGLRenderer; scene = new T.Scene(); camera = new T.PerspectiveCamera(50, 1, 0.5, 120);
  calm = false; lost = false; place: PlaceId | null = null;
  shake = 0;
  private sun = new T.DirectionalLight(); private fill = new T.HemisphereLight();
  private paintJob = new T.MeshLambertMaterial({ vertexColors: true });
  private glow = new T.MeshBasicMaterial({ vertexColors: true });
  private road: T.Mesh<T.PlaneGeometry, T.MeshLambertMaterial>; private ground: T.Mesh<T.PlaneGeometry, T.MeshLambertMaterial>; private edges: T.Mesh<T.BoxGeometry, T.MeshLambertMaterial>[];
  private props: Herd[] = []; private foes = {} as Record<EnemyId | 'shell', Herd>;
  private shadows: Herd; private men: Herd; private keys: Herd; private fallen: Herd; private bits: Herd; private bullets = {} as Record<WeaponId, Herd>; private balls: Herd; private slams: Herd | null = null; private rings: Herd; private crates: Herd; private barrels: Herd; private posts: Herd; private pins: Herd; private patches: Herd; private goose: Herd;
  private prizes = {} as Record<string, Herd>; private arches: Arch[] = []; private strips: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>[] = [];
  private boss: T.Mesh | null = null; private bossId: BossId | null = null; private bossPaint = new T.MeshLambertMaterial({ vertexColors: true });
  private tokens = {} as Record<PowerId, Herd>; private bubbles: Herd; private dome: T.Mesh<T.SphereGeometry, T.MeshBasicMaterial>; private halo: T.Mesh<T.RingGeometry, T.MeshBasicMaterial>; private pointer: T.Mesh<T.RingGeometry, T.MeshBasicMaterial>; private dash = 0;
  glyphs = new Glyphs();
  private dust: Bit[] = []; private dustAt = 0; private flying: Bit[] = []; private waves: { x: number; z: number; r: number; t: number }[] = []; private drops: { x: number; w: number; t: number }[] = []; private notes: Note[] = [];
  private px = new Float32Array(CROWD); private pz = new Float32Array(CROWD); private grown = new Float32Array(CROWD);
  private clock = 0; private roll = 0; private lean = 0; private lastX = 0; private punch = 0; private camX = 0; private ratio = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
    canvas.addEventListener('webglcontextlost', () => { this.lost = true; this.letGo(); });
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.resize(); const p = this.place!; this.place = null; this.setPlace(p); });
    const s = this.scene, lit = this.paintJob;
    this.sun.position.set(-6, 14, 8); s.add(this.sun, this.fill);
    this.ground = new T.Mesh(new T.PlaneGeometry(120, 120), new T.MeshLambertMaterial()); this.ground.rotation.x = -Math.PI / 2; this.ground.position.set(0, -0.25, -40);
    this.road = new T.Mesh(new T.PlaneGeometry(ROAD * 2 + 0.8, 90), new T.MeshLambertMaterial()); this.road.rotation.x = -Math.PI / 2; this.road.position.set(0, 0, -35);
    this.edges = [-1, 1].map(k => { const e = new T.Mesh(new T.BoxGeometry(0.35, 0.45, 90), new T.MeshLambertMaterial()); e.position.set(k * (ROAD + 0.55), 0, -35); return e; });
    s.add(this.ground, this.road, ...this.edges);
    const disc = new T.CircleGeometry(0.5, 22); disc.rotateX(-Math.PI / 2);
    this.shadows = new Herd(disc, new T.MeshBasicMaterial({ color: 0x1c1436, transparent: true, opacity: 0.22, depthWrite: false }), 620, s); this.shadows.mesh.renderOrder = 1;
    this.men = new Herd(M.soldier(), lit, CROWD, s, true); this.keys = new Herd(M.key(), lit, CROWD, s); this.fallen = new Herd(M.soldier(), lit, 40, s);
    const cube = new T.BoxGeometry(1, 1, 1), plain = new T.MeshLambertMaterial();
    this.bits = new Herd(cube, plain, BITS, s, true);
    for (const w of Object.keys(M.bulletShapes) as WeaponId[]) this.bullets[w] = new Herd(M.bulletShapes[w](), this.glow, 520, s, w === 'fan');
    this.balls = new Herd(M.ballShape(), lit, 40, s, true); this.crates = new Herd(M.crateShape(), lit, 10, s, true); this.barrels = new Herd(M.barrelShape(), lit, 10, s, true); this.posts = new Herd(M.gatePost(), lit, 24, s);
    this.pins = new Herd(M.pinShape(), lit, 300, s, true); this.goose = new Herd(M.gooseShape(), lit, 1, s);
    const square = new T.PlaneGeometry(1, 1); square.rotateX(-Math.PI / 2);
    this.patches = new Herd(square, new T.MeshBasicMaterial({ color: 0xe8332a, transparent: true, opacity: 0.3, depthWrite: false }), 8, s); this.patches.mesh.renderOrder = 1;
    for (const [k, f] of Object.entries(M.prizeShapes)) this.prizes[k] = new Herd(f(), lit, 6, s);
    const hoop = new T.RingGeometry(0.72, 1, 32); hoop.rotateX(-Math.PI / 2);
    this.rings = new Herd(hoop, new T.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.75, depthWrite: false }), 24, s); this.rings.mesh.renderOrder = 3;
    for (let i = 0; i < 9; i++) {
      const panel = new T.Mesh(new T.PlaneGeometry(1, 2.5), new T.MeshBasicMaterial({ transparent: true, opacity: 0.5, side: T.DoubleSide, depthWrite: false })); panel.position.y = 1.5; panel.renderOrder = 4;
      const group = new T.Group(); group.add(panel); group.visible = false; s.add(group); this.arches.push({ group, panel });
    }
    for (const id of POWER_IDS) this.tokens[id] = new Herd(M.powerShapes[id](), lit, 4, s);
    this.bubbles = new Herd(new T.SphereGeometry(1, 20, 14), new T.MeshBasicMaterial({ transparent: true, opacity: 0.34, depthWrite: false }), 8, s, true); this.bubbles.mesh.renderOrder = 5;
    this.dome = new T.Mesh(new T.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshBasicMaterial({ color: AURA.shield, transparent: true, opacity: 0.3, depthWrite: false })); this.dome.renderOrder = 6;
    const flat = (inner: number, sides: number) => { const m = new T.Mesh(new T.RingGeometry(inner, 1, sides), new T.MeshBasicMaterial({ transparent: true, opacity: 0.8, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 3; s.add(m); return m; };
    this.halo = flat(0.82, 40); this.pointer = flat(0, 3); s.add(this.dome);
    const warn = stripes();
    for (let i = 0; i < 4; i++) { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: warn.clone(), transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.03; m.visible = false; m.renderOrder = 2; s.add(m); this.strips.push(m); }
    for (let i = 0; i < BITS; i++) this.dust.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, full: 1, size: 0, r: 1, g: 1, b: 1, spin: 0, flat: false });
    s.add(this.glyphs.mesh);
    this.ratio = Math.min(devicePixelRatio || 1, 2);
    this.resize(); this.setPlace('room');
  }

  resize() {
    const w = innerWidth, h = innerHeight, a = w / h;
    this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(w, h, false);
    this.camera.aspect = a;
    // The whole road has to fit across the screen where the squad stands, however narrow the phone.
    const reach = 15.6, half = Math.atan((ROAD + 0.95) / reach);
    this.camera.fov = Math.max(48, 2 * Math.atan(Math.tan(half) / a) * 180 / Math.PI);
    this.camera.updateProjectionMatrix();
  }
  /** After a loss three.js starts afresh, but every shape, paint and picture would still hold on to its old state: about 10 MB each time.
      Disposing frees that; whatever is still in the scene is sent to the graphics chip again at the next drawing. */
  private letGo() {
    this.scene.traverse(o => {
      if (!(o instanceof T.Mesh)) return;
      if (o instanceof T.InstancedMesh) o.dispose();
      o.geometry.dispose();
      for (const m of [o.material].flat() as (T.Material & { map?: T.Texture | null; uniforms?: { map?: { value: T.Texture } } })[]) { m.map?.dispose(); m.uniforms?.map?.value.dispose(); m.dispose(); }
    });
  }
  /** Fewer dots when the phone cannot keep up. */
  easeOff() { if (this.ratio <= 1.25) return false; this.ratio = Math.max(1.25, this.ratio - 0.35); this.resize(); return true; }

  setPlace(p: PlaceId) {
    if (p === this.place) return;
    this.place = p;
    const l = LOOKS[p], old = [this.road.material.map, this.ground.material.map];
    this.scene.background = new T.Color(l.sky); this.scene.fog = new T.Fog(l.sky, l.fogNear, l.fogFar);
    this.sun.color.setHex(l.sun); this.sun.intensity = l.sunPower; this.fill.color.setHex(l.fill); this.fill.groundColor.setHex(l.ground); this.fill.intensity = l.fillPower;
    const road = roadPicture[p](), ground = groundPicture[p](); road.repeat.set(1, 4.5); ground.repeat.set(6, 6);
    this.road.material.map = road; this.ground.material.map = ground; this.road.material.needsUpdate = this.ground.material.needsUpdate = true;
    for (const t of old) { t?.dispose(); empty(t); }
    for (const t of [road, ground]) t.onUpdate = () => empty(t);
    for (const e of this.edges) e.material.color.setHex(l.edge);
    for (const h of this.props) h.dispose();
    for (const h of Object.values(this.foes)) h.dispose();
    this.props = M.scenery[p]().map(g => new Herd(g, this.paintJob, 12, this.scene));
    const shapes = M.enemyShapes(p);
    for (const k of [...ENEMY_IDS, 'shell'] as const) this.foes[k] = new Herd(shapes[k], this.paintJob, k === 'walker' ? 480 : k === 'brute' || k === 'jack' || k === 'thief' || k === 'tinker' || k === 'roller' ? 40 : 260, this.scene, true);
  }
  /** Clears what is left of the last run. */
  reset() { for (const b of this.dust) b.life = 0; this.flying.length = this.waves.length = this.drops.length = this.notes.length = 0; this.grown.fill(0); this.shake = this.punch = 0; for (let i = 0; i < CROWD; i++) { this.px[i] = this.pz[i] = 0; } }

  // ---- one-off effects ----
  puff(x: number, y: number, z: number, n: number, hexes: number[], speed = 4, size = 0.16) {
    if (this.calm) n = Math.ceil(n / 3);
    for (let i = 0; i < n; i++) {
      const b = this.dust[this.dustAt = (this.dustAt + 1) % BITS]!, a = Math.random() * 6.3, v = speed * (0.4 + Math.random() * 0.8);
      paint.setHex(hexes[Math.floor(Math.random() * hexes.length)]!);
      b.x = x; b.y = y; b.z = z; b.vx = Math.cos(a) * v; b.vz = Math.sin(a) * v * 0.7; b.vy = 2 + Math.random() * speed; b.life = b.full = 0.35 + Math.random() * 0.4; b.size = size * (0.6 + Math.random() * 0.8); b.r = paint.r; b.g = paint.g; b.b = paint.b; b.spin = Math.random() * 12; b.flat = Math.random() < 0.5;
    }
  }
  tumble(x: number, z: number, n: number) { for (let i = 0; i < Math.min(n, 8) && this.flying.length < 36; i++) this.flying.push({ x: x + (Math.random() - 0.5), y: 0.4, z, vx: (Math.random() - 0.5) * 9, vy: 6 + Math.random() * 5, vz: 1 + Math.random() * 5, life: 1.3, full: 1.3, size: 1, r: 1, g: 1, b: 1, spin: Math.random() * 9 - 4.5, flat: false }); }
  ring(x: number, z: number, r: number) { if (this.waves.length < 20) this.waves.push({ x, z: -z, r, t: 0 }); }
  note(text: string, x: number, y: number, z: number, hex: number, size = 1, word?: Note['word']) { if (this.notes.length > 12) this.notes.shift(); this.notes.push({ text, word, x, y, z, t: 0, hex, size }); }
  slam(x: number, w: number) { this.drops.push({ x, w, t: 0 }); this.shake = Math.max(this.shake, 0.5); this.puff(x, 0.2, 0, 14, [0xfff1d6, 0xffd23f], 6); }
  bump() { this.punch = 1; }
  prizeKey(r: Reward) { return r.kind === 'weapon' ? r.w : r.kind; }

  /** `alpha` is how far we are between two steps of the rules, 0 to 1. `lead` is where the finger is now. */
  draw(sim: Sim, alpha: number, dt: number, lead: number, idle = false, dash = 0) {
    if (this.lost) return;
    this.clock += dt; this.glyphs.begin();
    const t = this.clock, back = 1 - alpha, scroll = sim.state === 'run' ? sim.roll : 0, dist = sim.dist - scroll * back + (idle ? (this.roll += dt * 3) : 0);
    const X = lead; this.dash = dash;
    this.road.material.map!.offset.y = (dist / 20) % 1; this.ground.material.map!.offset.y = (dist / 20) % 1;
    this.drawScenery(dist);
    this.lean += ((X - this.lastX) / Math.max(dt, 0.001) * 0.02 - this.lean) * Math.min(1, dt * 14); this.lastX = X;
    this.drawSquad(sim, X, t, dt, idle);
    this.drawFoes(sim, back, t);
    this.drawGlyphs(sim, back, t, dt, X, idle);
    this.drawBoss(sim, back, t, dt);
    this.drawSpills(sim, back); this.drawGoose(sim, t, idle);
    this.drawBits(dt, scroll / STEP); this.drawPowers(sim, back, t, X);
    const fat = 1.1 + Math.min(0.5, sim.squad / 240);
    for (let i = 0; i < sim.bullets.n; i++) {
      const b = sim.bullets.items[i]!, h = this.bullets[b.w];
      h.put(b.x - b.vx * back, 0.5, -(b.z - b.vz * back), fat, fat, fat, 0, -Math.atan2(b.vx, b.vz), b.w === 'fan' ? t * 9 + i : 0);
      if (b.w === 'fan') { paint.setHex([0xff7a5c, 0xffd23f, 0x5be0cf, 0xff9ad0][i % 4]!); h.tint(paint.r, paint.g, paint.b); }
    }
    for (let i = 0; i < sim.balls.n; i++) { const b = sim.balls.items[i]!, x = b.x - b.vx * back, z = -(b.z - b.vz * back); this.balls.put(x, b.r, z, b.r * 2, b.r * 2, b.r * 2, t * 9); this.balls.tint(1 + b.flash); this.shadows.put(x, 0.04, z, b.r * 2.2); }
    for (const h of [this.shadows, this.men, this.keys, this.fallen, this.bits, this.balls, this.rings, this.crates, this.barrels, this.posts, this.pins, this.patches, this.goose, this.bubbles, ...Object.values(this.tokens), ...Object.values(this.prizes), ...Object.values(this.bullets), ...Object.values(this.foes), ...this.props]) h.end();
    this.slams?.end();
    this.glyphs.end();
    this.shake = Math.max(0, this.shake - dt * 2.4); this.punch = Math.max(0, this.punch - dt * 5);
    this.camX += (X * 0.16 - this.camX) * Math.min(1, dt * 6);
    // On the first screen the squad stands between the title and the buttons.
    if (idle) this.camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * 0.16, innerWidth, innerHeight); else if (this.camera.view?.enabled) this.camera.clearViewOffset();
    const s = this.calm ? 0 : this.shake * this.shake * 0.7;
    this.camera.position.set(this.camX + Math.sin(t * 71) * s, 11.4 + Math.sin(t * 83) * s, 9.4);
    this.camera.lookAt(this.camX * 0.8, 0, -7.2);
    this.renderer.render(this.scene, this.camera);
  }

  /** One still picture, from a camera of its own. Only used by poster.ts in dev builds. */
  poster(sim: Sim, what: 'preview' | 'icon') {
    this.calm = true;
    const pose = this.camera.lookAt.bind(this.camera), icon = what === 'icon';
    this.camera.lookAt = (() => { this.camera.fov = icon ? 18.5 : 40; this.camera.clearViewOffset(); if (!icon) this.camera.setViewOffset(innerWidth, innerHeight, -innerWidth * 0.17, 0, innerWidth, innerHeight); this.camera.updateProjectionMatrix(); if (icon) { this.camera.position.set(1, 1.5, -3.4); pose(0.02, 0.88, 0); } else { this.camera.position.set(1.4, 8.2, 9.2); pose(0, 0.2, -6); } }) as typeof this.camera.lookAt;
    if (icon) {
      this.scene.add(new T.Mesh(M.portrait(), this.paintJob)); this.scene.background = new T.Color(0x8fa4ee); this.scene.fog = null; this.sun.position.set(5, 8, -9);
      for (const o of [this.road, this.ground, ...this.edges]) o.visible = false;
      for (const h of this.props) h.dispose(); this.props = []; sim.squad = 0;
      this.drawScenery = () => {};
    }
    for (let i = 0; i < 80; i++) this.draw(sim, 1, 0.016, sim.x, icon);
  }

  private drawScenery(dist: number) {
    const span = 88, kinds = this.props.length;
    for (let i = 0; i < 22; i++) {
      const side = i % 2 ? 1 : -1, z = 14 - ((((i * 4 + 88 - dist) % span) + span) % span), lap = Math.floor((i * 4 + 88 - dist) / span), n = noise(i + lap * 31);
      const s = 0.8 + n * 0.45, x = side * (8.6 + n * 3.4);
      this.props[Math.floor(noise(i * 3 + lap * 17) * kinds) % kinds]!.put(x, -0.25, z, s, s, s, 0, side * -0.35 + (n - 0.5) * 0.9);
      this.shadows.put(x, -0.2, z, 3.6 * s);
    }
  }

  private drawSquad(sim: Sim, X: number, t: number, dt: number, idle: boolean) {
    const n = Math.min(sim.squad, CROWD), R = squadRadius(sim.squad), run = idle ? 5 : 11, ease = 1 - Math.exp(-dt * 9);
    const step = Math.min(0.36, n > 1 ? R / Math.sqrt(n) * 1.28 : 0);
    for (let i = 0; i < CROWD; i++) {
      if (i >= n) { this.grown[i] = 0; continue; }
      const d = Math.sqrt(i) * step, a = i * 2.39996;
      if (!this.grown[i]) { this.px[i] = Math.cos(a) * d * 1.6; this.pz[i] = Math.sin(a) * d + 1; }
      this.px[i]! += (Math.cos(a) * d - this.px[i]!) * ease; this.pz[i]! += (Math.sin(a) * d - this.pz[i]!) * ease;
      this.grown[i] = Math.min(1, this.grown[i]! + dt * 5);
      const g = this.grown[i]!, pop = g < 1 ? Math.sin(g * 2.2) * 1.22 : 1, x = Math.max(0.1 - ROAD, Math.min(ROAD - 0.1, X + this.px[i]!)), z = this.pz[i]! - this.dash * this.dash * 26 * (0.8 + noise(i) * 0.5), ph = t * run + i * 1.9;
      const hop = Math.abs(Math.sin(ph)) * 0.09, roll = Math.sin(ph) * 0.1 - this.lean * 0.35;
      this.men.put(x, hop, z, pop, pop * (1 + Math.sin(ph * 2) * 0.03), pop, -0.06, -this.lean * 0.3, roll);
      const shade = 0.94 + noise(i) * 0.12, hot = sim.power.double > 0 ? 0.25 + Math.sin(t * 14 + i) * 0.12 : 0, dim = sim.power.shield > 0 ? 0.9 : 1; this.men.tint((shade + hot * 2) * dim, shade + hot, shade * (hot ? 0.8 : 1));
      this.keys.put(x - Math.sin(roll) * 0.45, hop + 0.46 * pop, z + 0.2 * pop, pop, pop, pop, 0, 0, t * 4 + i);
      this.shadows.put(x, 0.02, z + 0.04, 0.55 * pop);
    }
  }

  private drawFoes(sim: Sim, back: number, t: number) {
    for (let i = 0; i < sim.foes.n; i++) {
      const f = sim.foes.items[i]!, x = f.x - f.vx * back, z = -(f.z - f.vz * back), ph = t * (f.kind === 'runner' || f.kind === 'zig' ? 15 : f.kind === 'brute' ? 4 : 8) + f.seed * 20;
      const h = this.foes[f.kind], w = Math.sin(ph), hit = 1 - f.flash * 0.14, soft = this.place === 'kitchen' ? 0.13 : 0.05, turn = Math.atan2(f.vx * 1.4, 0.13) * 0.4;
      if (f.kind === 'roller') { // turns as fast as it travels
        h.put(x, f.r, z, f.r * 2, f.r * 2, f.r * 2, -f.z / f.r, 0, 0.2); if (sim.power.freeze > 0) h.tint(0.6 + f.flash, 0.95 + f.flash, 1.7 + f.flash); else h.tint(1 + f.flash * 0.6);
        this.shadows.put(x, 0.03, z, f.r * 2.3); if (f.z < 42) this.glyphs.text(String(Math.ceil(f.hp)), x, f.r * 2 + 0.55, z, 0.85, 0xffffff); continue;
      }
      const jump = f.kind === 'zig' ? Math.abs(Math.sin(ph * 0.45)) * 0.7 : Math.abs(w) * 0.07, up = f.kind === 'jack' ? 1 + Math.min(0.25, Math.max(0, f.t - 1.7) * 0.5) : 1;
      h.put(x, jump, z, (1 + w * soft) * (2 - hit), (1 - w * soft) * hit * up, 1 + w * soft, -0.05, turn, f.kind === 'brute' ? w * 0.05 : w * 0.12);
      if (sim.power.freeze > 0) h.tint(0.6 + f.flash, 0.95 + f.flash, 1.7 + f.flash); else h.tint(1 + f.flash * 1.5);
      if (f.armour > 0) { this.foes.shell.put(x, jump, z, 1, 1, 1, 0, turn, 0); this.foes.shell.tint(1 + f.flash); }
      this.shadows.put(x, 0.03, z, f.r * 2.3);
      if (f.kind === 'brute' && f.z < 42) this.glyphs.text(String(Math.ceil(f.hp)), x, 2.35, z, 0.95, 0xffffff);
    }
  }

  /** Drawing pins: a red patch as big as the part that hurts, with pins scattered over it. */
  private drawSpills(sim: Sim, back: number) {
    const roll = sim.state === 'run' ? sim.roll * back : 0;
    for (const p of sim.spills) {
      const near = p.z + roll;
      this.patches.put(p.x, 0.045, -(near + p.len / 2), p.half * 2, 1, p.len);
      const across = Math.floor(p.half * 2 / 0.86), rows = Math.floor(p.len / 0.95);
      for (let i = 0; i < across * rows; i++) {
        const a = noise(i + 3), b = noise(i + 71), x = p.x - p.half + ((i % across) + 0.25 + a * 0.5) / across * p.half * 2, z = -(near + (Math.floor(i / across) + 0.25 + b * 0.5) / rows * p.len);
        this.pins.put(x, 0.05, z, 1, 1, 1, (a - 0.5) * 0.5, a * 6, (b - 0.5) * 0.5); paint.setHex([0xe8553f, 0xffd23f, 0x3f8fe0, 0xfffaf0][i % 4]!); this.pins.tint(paint.r, paint.g, paint.b);
      }
    }
  }
  private drawGoose(sim: Sim, t: number, idle: boolean) {
    if (!sim.perks.goose || idle || sim.state === 'lost') return;
    const g = sim.goose, z = 0.5 - this.dash * this.dash * 26, hop = Math.abs(Math.sin(t * 9)) * 0.1 + g.honk * 0.18;
    this.goose.put(g.x, hop, z, 1.05, 1.05 - g.honk * 0.12, 1.05, -g.honk * 0.25, 0, Math.sin(t * 9) * 0.09); this.shadows.put(g.x, 0.03, z, 0.8);
  }

  private gateText(g: Standing, z: number, t: number, alpha: number) {
    if (g.wrap) {
      this.glyphs.text('?', g.x, 1.95, z, 1.9 * (1 + g.flash * 0.16), 0xffffff, alpha); this.glyphs.word('MYSTERY', g.x, 0.75, z, 0.62, 0xffffff, alpha);
      this.glyphs.word('SHOOT IT!', g.x, 3.45 + Math.abs(Math.sin(t * 5)) * 0.18, z, 0.62, GOLD, alpha); return;
    }
    const v = Math.floor(Math.abs(g.v) + 0.001), x = g.x, wide = g.half * 2, num = g.op === 'add' ? `${g.v < 0 ? '−' : '+'}${v}` : g.op === 'mul' ? `×${g.v}` : g.op === 'div' ? `÷${g.v}` : g.op === 'spread' ? '+1' : g.op === 'star' ? '+★' : `+${v}%`;
    const word = (op: Standing['op']) => (op === 'rate' ? 'FIRE RATE' : op === 'dmg' ? 'DAMAGE' : op === 'spread' ? 'SPREAD' : op === 'star' ? 'POPPER' : 'SOLDIERS'), small = Math.min(0.72, wide * 0.21), size = Math.min(1.85, wide / num.length * 1.5) * (1 + g.flash * 0.16);
    this.glyphs.text(num, x, g.also ? 2.5 : 1.95, z, g.also ? Math.min(size, 1.05) : size, 0xffffff, alpha);
    this.glyphs.word(word(g.op), x, g.also ? 1.72 : 0.75, z, g.also ? small * 0.75 : small, 0xffffff, alpha);
    // The price of a trade, in yellow on its own line.
    if (g.also) { this.glyphs.text(`−${Math.abs(g.also.v)}${g.also.op === 'add' ? '' : '%'}`, x, 1.02, z, 0.8, GOLD, alpha); this.glyphs.word(word(g.also.op), x, 0.36, z, small * 0.75, GOLD, alpha); }
    if (g.cap !== undefined) { const done = g.v >= g.cap; this.glyphs.word(done ? 'MAXED!' : g.sink && !g.flash ? 'SINKING!' : 'SHOOT IT!', x, 3.45 + (done ? 0 : Math.abs(Math.sin(t * 5)) * 0.18), z, 0.62, GOLD, alpha); }
  }
  /** Bubbles on the road, and what the squad looks like while a power lasts. */
  private drawPowers(sim: Sim, back: number, t: number, X: number) {
    const roll = sim.state === 'run' ? sim.roll * back : 0, R = squadRadius(sim.squad) + 0.45;
    for (const k of sim.tokens) {
      const z = -(k.z + roll), y = 1.15 + Math.sin(t * 3) * 0.12; paint.setHex(AURA[k.power]);
      this.tokens[k.power].put(k.x, y, z, 1, 1, 1, 0.2, Math.sin(t * 2) * 0.5); this.bubbles.put(k.x, y, z, 0.95); this.bubbles.tint(paint.r, paint.g, paint.b);
      this.shadows.put(k.x, 0.04, z, 1.7); this.glyphs.word(k.power === 'double' ? 'DOUBLE FIRE' : k.power === 'coins' ? 'COIN RUSH' : k.power === 'shield' ? 'SHIELD' : 'FREEZE', k.x, 2.5, z, 0.62, 0xffffff);
    }
    // Each fades by blinking through its last second and a half.
    const on = (id: PowerId) => sim.power[id] > 0 && (sim.power[id] > 1.5 || this.calm || Math.sin(t * 22) > -0.3);
    this.dome.visible = on('shield') && sim.state === 'run'; this.dome.position.set(X, 0, 0); this.dome.scale.set(R, R * 0.35 + 1.25, R);
    const id = POWER_IDS.find(p => p !== 'shield' && on(p)); this.halo.visible = !!id && sim.state === 'run';
    if (id) { this.halo.material.color.setHex(AURA[id]); this.halo.position.set(X, 0.07, 0); this.halo.scale.setScalar(R * (1 + Math.sin(t * 8) * 0.04)); }
    // An arrow under the middle of the squad: whatever it points into is what you walk through.
    const g = sim.gates.find(k => !k.used); this.pointer.visible = !!g && g.z < 20 && sim.state === 'run';
    if (this.pointer.visible) { this.pointer.position.set(X, 0.08, -squadRadius(sim.squad) - 3.6); this.pointer.rotation.z = Math.PI / 2; this.pointer.scale.set(0.62, 0.62, 1); this.pointer.material.color.setHex(throughGate(g!, X) >= 0 ? GOLD : 0xffffff); }
  }

  private drawGlyphs(sim: Sim, back: number, t: number, dt: number, X: number, idle: boolean) {
    const g = this.glyphs, roll = sim.state === 'run' ? sim.roll * back : 0;
    let a = 0;
    for (const arch of this.arches) arch.group.visible = false;
    for (let i = sim.gates.length - 1; i >= 0; i--) {
      const row = sim.gates[i]!, z = -(row.z + roll);
      if (row.z > 56) continue;
      const aim = row.used ? row.taken : row.z < 20 ? throughGate(row, X) : -1;
      row.gates.forEach((gate, k) => {
        const arch = this.arches[a++]; if (!arch) return;
        const wide = gate.half * 2, good = isGood(gate), chosen = aim === k, taken = row.used > 0 && chosen, fade = row.used ? Math.max(0, 1 - row.used * 5) : 1;
        arch.group.visible = fade > 0; arch.group.position.set(gate.x, 0, z); arch.panel.scale.set(wide - 0.2, taken ? 1 + row.used * 2 : 1, 1);
        // Blue helps, red hurts, purple does both, gold is as good as it gets. The one you are lined up with gets brighter, and nothing moves: moving posts pulled the eye off the road.
        arch.panel.material.color.setHex(GATE[gate.wrap ? 'gift' : gate.also ? 'both' : !good ? 'bad' : gate.cap !== undefined && gate.v >= gate.cap ? 'best' : 'good'][chosen ? 1 : 0]!);
        arch.panel.material.opacity = Math.min(0.95, (0.45 + gate.flash * 0.2 + (chosen ? 0.5 : 0)) * fade);
        this.posts.put(gate.x - gate.half + 0.1, 0, z, 1); this.posts.put(gate.x + gate.half - 0.1, 0, z, 1);
        if (fade > 0 && !taken) this.gateText(gate, z, t, fade);
      });
    }
    for (const c of [...sim.crates].reverse()) {
      const z = -(c.z + roll), jolt = Math.sin(t * 60) * 0.05 * c.flash, boom = c.reward.kind === 'boom', h = boom ? this.barrels : this.crates;
      h.put(c.x + jolt, 0, z, 1 + c.flash * 0.03, 1 - c.flash * 0.03, 1); h.tint(1 + c.flash * 0.6);
      this.shadows.put(c.x, 0.03, z, 2.8);
      const key = this.prizeKey(c.reward);
      if (!boom) this.prizes[key]!.put(c.x, 2.75 + Math.sin(t * 3 + c.x) * 0.12, z, 1.1, 1.1, 1.1, 0.25, Math.sin(t * 1.6) * 0.6);
      if (c.reward.kind === 'squad') g.text(`+${c.reward.v}`, c.x + 0.95, 2.6, z, 0.95, GREEN);
      if (boom) g.word('BOOM', c.x, 2.7, z, 0.75, GOLD);
      g.text(String(Math.ceil(c.hp)), c.x, 0.85, z + 0.8, 1.35 + c.flash * 0.16, 0xffffff);
    }
    for (let i = this.notes.length - 1; i >= 0; i--) {
      const n = this.notes[i]!; n.t += dt;
      if (n.t > 1.1) { this.notes.splice(i, 1); continue; }
      const up = n.t * 1.6, alpha = Math.min(1, (1.1 - n.t) * 3), pop = n.size * (n.t < 0.12 ? 0.5 + n.t * 5 : 1.1);
      if (n.word) g.word(n.word, n.x, n.y + up, n.z, pop, n.hex, alpha); else g.text(n.text, n.x, n.y + up, n.z, pop, n.hex, alpha);
    }
    if (!idle && sim.squad > 0 && !this.dash) g.text(String(sim.squad), X, 2.05 + squadRadius(sim.squad) * 0.35, 0.1, 1.25 * (1 + this.punch * 0.35), 0xffffff);
  }

  private drawBoss(sim: Sim, back: number, t: number, dt: number) {
    const b = sim.boss;
    if (b && this.bossId !== b.id) {
      this.boss?.geometry.dispose(); this.boss?.removeFromParent(); this.slams?.dispose();
      this.boss = new T.Mesh(M.bossShapes[b.id](), this.bossPaint); this.boss.frustumCulled = false; this.scene.add(this.boss);
      this.slams = new Herd(M.slamShapes[b.id](), this.paintJob, 24, this.scene); this.bossId = b.id;
    }
    if (this.boss) this.boss.visible = !!b;
    if (b && this.boss) {
      const x = b.x - b.vx * back, z = -(b.z - b.vz * back), w = Math.sin(t * 5), soft = b.id === 'wobble' ? 0.07 : 0.025, lunge = b.attack > 0 ? Math.sin((1.2 - b.attack) / 1.2 * Math.PI) : 0;
      this.boss.position.set(x, Math.abs(w) * 0.12 + lunge * 0.8, z); this.boss.rotation.set(lunge * 0.22, w * 0.05 + b.vx * 3, w * 0.06);
      const s = 1.12; this.boss.scale.set(s * (1 + w * soft), s * (1 - w * soft), s * (1 + w * soft));
      const f = b.flash * 0.28; this.bossPaint.emissive.setRGB(f + (b.angry ? 0.12 : 0), f, f);
      // Nothing hurts it for now: the countdown that every ad has.
      if (b.guard > 0) { this.bossPaint.emissive.setRGB(0.1, 0.22, 0.4); this.glyphs.word('SKIP IN', x - 0.45, 7.1, z, 1.15, 0xffffff); this.glyphs.text(String(Math.ceil(b.guard)), x + 2.15, 7.1, z, 1.7, GOLD); }
      this.shadows.put(x, 0.05, z, BOSSES[b.id].r * 2.7);
    }
    for (let i = 0; i < this.strips.length; i++) {
      const m = this.strips[i]!, s = sim.strips[i];
      m.visible = !!s && s.t <= s.warn;
      if (!s || !m.visible) continue;
      const age = 1 - s.t / s.warn, len = 27;
      m.scale.set(s.w * 2, len, 1); m.position.set(s.x, 0.05, 4 - len / 2); m.material.map!.repeat.set(s.w * 0.8, len * 0.4);
      m.material.opacity = 0.32 + age * 0.35 + (this.calm ? 0 : Math.sin(age * age * 40) * 0.13);
      // What lands drops in only at the last moment, so it never hides the road.
      if (s.t < 0.16) for (let k = 0; k < 4; k++) this.slams?.put(s.x, s.t * 38, -0.5 - k * 6, Math.min(1.5, s.w * 0.85));
    }
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i]!; d.t += dt;
      if (d.t > 0.42) { this.drops.splice(i, 1); continue; }
      const y = d.t < 0.2 ? 0 : (d.t - 0.2) * 34;
      for (let k = 0; k < 4; k++) this.slams?.put(d.x, y, -0.5 - k * 6, Math.min(1.5, d.w * 0.85));
    }
  }

  private drawBits(dt: number, roll: number) {
    for (const b of this.dust) {
      if (b.life <= 0) continue;
      b.life -= dt; b.vy -= 16 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += (b.vz + roll * 0.5) * dt;
      if (b.y < 0.06) { b.y = 0.06; b.vy *= -0.4; b.vx *= 0.7; }
      const s = b.size * Math.min(1, b.life / b.full * 2.2), a = b.spin + b.life * 9;
      this.bits.put(b.x, b.y, b.z, s, b.flat ? s * 0.3 : s, s, a, a * 0.7, 0); this.bits.tint(b.r, b.g, b.b);
    }
    for (let i = this.flying.length - 1; i >= 0; i--) {
      const f = this.flying[i]!; f.life -= dt; f.vy -= 20 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += (f.vz + roll * 0.4) * dt;
      if (f.y < 0.1 && f.vy < 0) { f.y = 0.1; f.vy *= -0.45; }
      if (f.life <= 0) { this.flying.splice(i, 1); continue; }
      const s = Math.min(1, f.life * 3); this.fallen.put(f.x, f.y, f.z, s, s, s, f.life * f.spin, 0, f.life * f.spin * 0.8);
    }
    for (let i = this.waves.length - 1; i >= 0; i--) { const w = this.waves[i]!; w.t += dt * 3.4; if (w.t >= 1) { this.waves.splice(i, 1); continue; } const s = w.r * (0.3 + w.t * 0.8); this.rings.put(w.x, 0.12 + (1 - w.t) * 0.3, w.z, s, 1, s); }
  }
  /** Text colours for notes, so callers need no three.js. */
  static colours = { GOLD, GREEN, RED };
}
