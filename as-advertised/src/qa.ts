// Shortcuts for testing, in dev builds only: window.qa.
import { PERKS, PERK_IDS } from './data.ts';
import type { Item, Sim } from './sim.ts';
import type { Save } from './store.ts';
import type { View } from './view.ts';
import type { Steer } from './steer.ts';
import { clamp } from './sim.ts';
type Game = { steer: Steer; view: View; save: Save; start: (n: number) => void; title: () => void; shop: () => void; stages: () => void; pause: () => void; finish: () => void; readonly sim: Sim; mode: string; timing: () => { gaps: number[]; work: number[] }; clearTiming: () => void };
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
export function expose(g: Game) {
  const steer = () => { // a rough player, only for getting to later scenes
    const s = g.sim, gate = s.gates.find(k => !k.used), strip = s.strips.find(k => k.t <= k.warn);
    if (strip) return strip.x > 0 ? strip.x - strip.w - 2 : strip.x + strip.w + 2;
    if (gate && gate.z < 26) return [...gate.gates].sort((a, b) => (b.op === 'mul' ? 99 : b.v) - (a.op === 'mul' ? 99 : a.v))[0]!.x;
    if (s.boss) return s.boss.x;
    let x = 0, near = 40; for (let i = 0; i < s.foes.n; i++) { const f = s.foes.items[i]!; if (f.z > 0 && f.z < near) { near = f.z; x = f.x; } }
    return x;
  };
  const qa = {
    ...g, get sim() { return g.sim; }, get mode() { return g.mode; },
    state: () => ({ mode: g.mode, state: g.sim.state, squad: g.sim.squad, dist: Math.round(g.sim.dist), weapon: g.sim.weapon, level: g.sim.level, foes: g.sim.foes.n, bullets: g.sim.bullets.n, boss: g.sim.boss?.id ?? null, x: g.sim.x }),
    win: () => { g.sim.state = 'won'; g.finish(); }, lose: () => { g.sim.state = 'lost'; g.finish(); },
    poster: async (what: 'preview' | 'icon') => { g.start(0); g.mode = 'still'; (await import('./poster.ts')).poster(g.view, g.sim, what); },
    /** Everything open, plenty of coins. */
    rich: () => { g.save.coins = 9000; g.save.won = Array.from({ length: 40 }, (_, i) => 20 + i * 5); g.save.taught = true; g.title(); },
    /** Every perk at its highest. */
    perks: () => { qa.rich(); for (const id of PERK_IDS) g.save.perks[id] = PERKS[id].costs.length; g.title(); },
    /** One new road idea after another, close together, to look at. */
    look: (stage: number, items: Item[], seconds: number, squad = 30, x = 0) => { qa.jump(stage); const s = g.sim; s.course.items = items; s.course.length = 1e4; s.squad = squad; for (let i = 0; i < seconds * 60; i++) { g.steer.set(x); s.target = x; s.step(); s.squad = Math.max(s.squad, squad); s.news.length = 0; } g.mode = 'still2'; return qa.state(); },
    /** One model large and on its own, `turn` in radians: qa.model('advert'), qa.model('tree.walker'). */
    model: async (names: string[], turn = 0) => {
      const M = await import('./models.ts'), T = await import('three'), v = g.view as unknown as { paintJob: import('three').Material };
      g.start(0); g.mode = 'still'; document.querySelector('#app')!.innerHTML = '';
      const scene = new T.Scene(); scene.background = new T.Color(0xdfe6ee); const sun = new T.DirectionalLight(0xfff1d6, 2.1); sun.position.set(-6, 14, 8); scene.add(sun, new T.HemisphereLight(0xffffff, 0xb0a090, 1.9));
      const across = Math.ceil(Math.sqrt(names.length)), cell = 6;
      names.forEach((n, i) => {
        const [a, b] = n.split('.'), shape = b ? (b.startsWith('p') && !Number.isNaN(+b[1]!) ? M.scenery[a as 'room']()[+b[1]!]! : M.enemyShapes(a as 'room')[b as 'walker']) : a === 'goose' ? M.gooseShape() : a!.startsWith('~') ? M.slamShapes[a!.slice(1) as 'tock']() : M.bossShapes[a as 'tock']();
        const m = new T.Mesh(shape, v.paintJob); shape.computeBoundingBox(); const h = shape.boundingBox!.max.y - shape.boundingBox!.min.y, k = 4.6 / Math.max(h, 2.2, shape.boundingBox!.max.x * 1.8); m.scale.setScalar(k); m.rotation.y = turn; m.position.set((i % across) * cell, -Math.floor(i / across) * cell - shape.boundingBox!.min.y * k, 0); scene.add(m);
      });
      const half = across * cell / 2, cam = new T.PerspectiveCamera(20, innerWidth / innerHeight, 1, 400), far = half / Math.tan(Math.PI / 18) / Math.min(1, innerWidth / innerHeight) + 3; cam.position.set(half - cell / 2, -half + cell + far * 0.22, far); cam.lookAt(half - cell / 2, -half + cell - 0.7, 0);
      g.view.renderer.render(scene, cam);
    },
    /** Starts a stage (0 to 39, or -1 for endless) and plays the first `seconds` in an instant. */
    jump: (stage: number, seconds = 0, squad = 0) => {
      g.save.taught = true; g.start(stage); const s = g.sim; if (squad) s.squad = squad;
      for (let i = 0; i < seconds * 60 && s.state === 'run'; i++) { g.steer.set(s.target + clamp(steer() - s.target, -0.25, 0.25)); s.target = g.steer.target; if (squad) s.squad = Math.max(s.squad, squad); s.step(); if (i < seconds * 60 - 30) s.news = s.news.filter(n => n.e === 'weapon' || n.e === 'boss'); }
      return qa.state();
    },
    boss: (stage: number, seconds = 3, squad = 40) => { const s = (qa.jump(stage), g.sim), all = s.course.items; s.course.items = [all[all.length - 1]!]; s.dist = s.course.length - 20; s.squad = squad; for (let i = 0; i < seconds * 60; i++) { g.steer.set(s.boss?.x ?? 0); s.target = g.steer.target; s.step(); s.squad = Math.max(s.squad, squad); s.news.length = 0; } return qa.state(); },
    /** The worst case: 400 enemies, a full squad with the busiest weapon. Returns frame times in milliseconds. */
    stress: async (seconds = 6) => {
      qa.jump(-1); const s = g.sim; s.weapon = 'fan'; s.level = 1; s.spread = 2; s.rateMul = 2; g.clearTiming(); let most = 0, shots = 0;
      const end = performance.now() + seconds * 1000;
      while (performance.now() < end) { s.squad = 300; s.state = 'run'; while (s.foes.n < 400) s.addFoe((['walker', 'runner', 'shield', 'splitter', 'zig'] as const)[s.foes.n % 5]!, Math.random() * 9 - 4.5, 12 + Math.random() * 44, 400); g.steer.set(Math.sin(performance.now() / 500) * 3); most = Math.max(most, s.foes.n); shots = Math.max(shots, s.bullets.n); await wait(30); }
      const { gaps, work } = g.timing(), sum = (l: number[]) => { const a = l.slice(5).sort((p, q) => p - q); return { mean: +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2), p95: +a[Math.floor(a.length * 0.95)]!.toFixed(2), worst: +a[a.length - 1]!.toFixed(2) }; };
      return JSON.stringify({ enemies: most, bullets: shots, frames: gaps.length, gap: sum(gaps), work: sum(work), calls: g.view.renderer.info.render.calls, triangles: g.view.renderer.info.render.triangles });
    },
  };
  (window as unknown as { qa: unknown }).qa = qa;
}
