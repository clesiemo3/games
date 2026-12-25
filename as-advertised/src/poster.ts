// Poses the game for its link picture and home screen icon. Dev builds only; used by scripts/pictures.mjs.
import type { Sim } from './sim.ts';
import type { View } from './view.ts';
export function poster(view: View, sim: Sim, what: 'preview' | 'icon') {
  document.querySelector('#app')!.innerHTML = what === 'icon' ? '' : `<div style="max-width:none;padding:0"><div style="position:absolute;left:26px;top:22px;white-space:nowrap;font-weight:900;line-height:.9;letter-spacing:-.02em;font-size:50px;color:#fffaf0;-webkit-text-stroke:8px #2b2440;paint-order:stroke fill"><span style="font-size:31px;color:#ffc93c;letter-spacing:0">exactly</span><br>As<br>Advertised</div><div style="position:absolute;left:24px;bottom:26px;background:#fffaf0;border:3px solid #2b2440;border-radius:11px;padding:6px 12px;font-weight:900;font-size:18px;color:#2b2440">The game from the ad.<br>The actual one.</div></div>`;
  sim.squad = what === 'icon' ? 0 : 64; sim.x = sim.target = what === 'icon' ? 0 : -1.6; sim.foes.n = 0; sim.gates.length = 0; sim.crates.length = 0;
  if (what === 'preview') {
    for (let i = 0; i < 90; i++) sim.addFoe(i % 9 === 4 ? 'runner' : 'walker', (i % 10 - 4.5) * 0.95 + (Math.sin(i * 7) * 0.2), 14.5 + Math.floor(i / 10) * 1.25, 1);
    sim.addFoe('brute', 2.6, 11.5, 12);
    sim.gates.push({ z: 7.2, gates: [{ op: 'mul', v: 2, x: -2.45, home: -2.45, half: 2.3, flash: 0 }, { op: 'add', v: -10, x: 2.45, home: 2.45, half: 2.3, flash: 0 }], used: 0, taken: -1 });
    for (let i = 0; i < 34; i++) { const b = sim.bullets.add()!; Object.assign(b, { x: -1.6 + Math.sin(i * 2.4) * 1.3, z: 2 + i * 0.36, vx: 0, vz: 0.7, w: 'pea' }); }
  }
  view.poster(sim, what);
}
