// Shortcuts for testing, in dev builds only: window.qa.
import type { Sim } from './sim.ts';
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
    rich: () => { g.save.coins = 900; g.save.won = Array.from({ length: 16 }, (_, i) => 20 + i * 5); g.save.taught = true; g.title(); },
    /** Starts a stage (0 to 15, or -1 for endless) and plays the first `seconds` in an instant. */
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
