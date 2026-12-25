// The link preview and the home screen icon, drawn by the game itself. Only used by scripts/pictures.mjs, never in the published game.
import { Run } from './game.ts';
import { Layout } from './layout.ts';
import type { View } from './view.ts';

export function poster(view: View, icon: boolean) {
  const l = new Layout(60, 60, 5); l.startX = 0; l.startZ = 0;
  if (icon) l.at('berry', -0.62, 0.25).at('cupcake', 0.35, -0.25).at('sandwich', 1.12, 0.62, 0, 0.5).at('cookie', -1.45, -0.95).at('berry', 1.35, -0.95).at('cookie', 0.1, 1.65).at('apple', -1.55, 0.85);
  else {
    l.at('berry', 0.9, 0.35).at('cupcake', -0.45, 0.5).at('sandwich', -1.75, 0.3, 0, 0.4).at('apple', 0.35, -1.75).at('teapot', 1.85, 0.55).at('cookie', -0.7, -0.95).at('berry', 0.1, 1.1);
    l.at('cake', 4.4, -0.9).at('pie', 3.5, 2.3).at('bomb', -1.7, 3.1).at('juice', -2.6, -1.6, 0, 0.5).ring('cupcake', 0.4, -4.1, 0.62, 5).at('melon', 3.4, -3.8).at('apple', -3.9, 0.2).at('apple', -3.5, -0.9).stack(['sandwich', 'sandwich', 'sandwich', 'berry'], -1.9, -3.8).at('berry', 2.2, 3.1).at('berry', 1.5, 3.3).at('cookie', -0.4, 2.9).at('cookie', 0.4, 3.3).at('cookie', 5.6, 1.6).at('berry', 5.9, 0.7).at('teapot', 6.2, -3).at('sandwich', 6.4, 2.6, 0, 0.7).at('cupcake', 7.4, -0.8).at('cupcake', 7.9, 0.2);
    for (let i = 0; i < 6; i++) l.at(i % 2 ? 'berry' : 'cookie', -5 - i * 1.3, i % 2 ? 3 : -3.2);
  }
  const run = new Run({ id: 'p', theme: 'picnic', name: '', tip: '', w: 60, d: 60, time: 99, need: { pie: 1 }, puts: l.puts, walls: [], gates: [], puddles: [], currents: [], startX: 0, startZ: 0 });
  run.hole.size = icon ? 2 : 4; run.hole.r = icon ? 1.1 : 1.75;
  for (let i = 0; i < (icon ? 27 : 25); i++) { run.hole.r = icon ? 1.1 : 1.75; run.world.step(run.hole, () => {}); }
  const [w, h] = icon ? [512, 512] : [1200, 630], c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!;
  view.zoom = icon ? 0.37 : 0.8; view.lift = 0; view.load(run, 'pocket');
  view.gl.setPixelRatio(2); view.gl.setSize(w, h, false); view.camera.aspect = w / h; view.camera.updateProjectionMatrix();
  if (!icon) run.ox = run.hole.x;
  view.shift = icon ? 0 : -2.9; view.frame(0.001, 1);
  x.drawImage(view.gl.domElement, 0, 0, w, h); view.shift = 0;
  if (!icon) {
    x.textBaseline = 'alphabetic'; x.lineJoin = 'round';
    const word = (t: string, px: number, py: number, size: number, fat: number) => { x.font = `900 ${size}px ui-rounded, "SF Pro Rounded", sans-serif`; x.strokeStyle = '#2a2440'; x.lineWidth = fat; x.strokeText(t, px, py); x.fillStyle = '#fff6e2'; x.fillText(t, px, py); };
    word('Pocket', 52, 250, 150, 34); word('V', 52, 385, 150, 34); word('id', 300, 385, 150, 34);
    x.beginPath(); x.ellipse(228, 338, 60, 48, 0, 0, 7); x.fillStyle = '#2a2440'; x.lineWidth = 48; x.strokeStyle = '#2a2440'; x.stroke(); x.lineWidth = 15; x.strokeStyle = '#fff6e2'; const g = x.createLinearGradient(0, 290, 0, 386); g.addColorStop(0, '#4d4470'); g.addColorStop(1, '#100d22'); x.fillStyle = g; x.fill(); x.stroke();
    x.font = '800 33px ui-rounded, "SF Pro Rounded", sans-serif'; const t = 'Tip it in. Grow. Mind the bombs.', wide = x.measureText(t).width;
    x.fillStyle = '#2a2440'; x.beginPath(); x.roundRect(44, 438, wide + 44, 58, 24); x.fill(); x.fillStyle = '#fff6e2'; x.fillText(t, 66, 478);
  }
  // Slightly fewer shades: half the file size, no visible change.
  const d = x.getImageData(0, 0, w, h); for (let i = 0; i < d.data.length; i++) if (i % 4 < 3) d.data[i] = Math.min(255, Math.round(d.data[i] / 6) * 6); x.putImageData(d, 0, 0);
  return c.toDataURL('image/png');
}
