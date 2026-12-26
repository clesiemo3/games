// Development only: shortcuts for testing, and the pictures for link previews. Never part of the built game.
import { paint, tray } from './art.ts';
import { moves, type State } from './rules.ts';
import { careful } from './players.ts';
import { keep, save, type Mode, type Run } from './store.ts';
import { THEMES, type Theme } from './themes/index.ts';
import type { View } from './view.ts';
type Game = { view: View; enter: (m: Mode, level?: number, fresh?: boolean, extra?: number) => void; wear: (t: Theme) => void; readonly run: Run | null; readonly busy: boolean; act: (s: any) => Promise<void>; attempt: (id: number, dx: number, dy: number) => void; worlds: () => void; help: () => void; showMap: () => void; finish: () => void };
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));

export function install(game: Game) {
  const state = () => game.run?.state as State;
  const send = (type: string, x: number, y: number) => (document.elementFromPoint(x, y) ?? document.body).dispatchEvent(new PointerEvent('pointer' + type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 5, pointerType: 'touch', isPrimary: true }));
  const qa = {
    state, save, view: game.view, get busy() { return game.busy; },
    unlock(n = 100) { save.stars = save.stars.map((s, i) => i < n ? s || 1 + (i * 7) % 3 : s); keep(); game.showMap(); },
    level(n: number, theme?: string) { if (theme) qa.theme(theme); game.enter('level', n - 1, true); },
    mode(m: Mode, theme?: string) { if (theme) qa.theme(theme); game.enter(m, 0, true); },
    theme(id: string) { game.wear(THEMES.find(t => t.id === id)!); }, worlds: game.worlds, help: game.help, map: game.showMap,
    win() { const s = state(); for (const g of s.goals) g.have = g.n; game.finish(); }, lose() { state().moves = 0; game.finish(); },
    /** A real swipe or two real taps, as pointer events. */
    async swipe(a: number, b: number) { const p = game.view.center(a), q = game.view.center(b); send('down', p.x, p.y); for (let i = 1; i <= 4; i++) { await wait(12); send('move', p.x + (q.x - p.x) * i / 4, p.y + (q.y - p.y) * i / 4); } send('up', q.x, q.y); },
    async tap(i: number) { const p = game.view.center(i); send('down', p.x, p.y); await wait(20); send('up', p.x, p.y); },
    async rest() { for (let n = 0; n < 2000 && game.busy; n++) await wait(10); },
    /** Plays on by itself with real swipes and taps. */
    async auto(turns = 100) { let n = 0; while (n < turns && game.run && !document.querySelector('dialog[open]')) { await qa.rest(); const s = state(); if (!s || document.querySelector('dialog[open]')) break; const m = careful(s); if (!m) break; if (n % 3 === 2) { await qa.tap(m[0]); await qa.tap(m[1]); } else await qa.swipe(...m); n++; await wait(40); await qa.rest(); } return n; },
    moves: () => moves(state()), sheet, picture,
  };
  (window as any).qa = qa;
}
function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!]; }
/** Every drawing of every theme, at a large size and at phone size, as a picture. */
export function sheet(id: string) {
  const t = THEMES.find(q => q.id === id)!, [c, g] = canvas(1000, 1340), keys = [0, 1, 2, 3, 4, 5].flatMap(k => [`p${k}`]).concat(['wild', 'item', 'p0row', 'p1row', 'p2row', 'p3col', 'p4col', 'p5col', 'p0puff', 'p4puff', 'b1', 'b2', 'c1', 'c2', 'lock', 'zip', 'puff', 'b3', 'o0', 'o1', 'o2', 'o3', 'o4', 'o5', 'q1', 'q3', 'guest', 'u0', 'u3', 'y0', 'y3']);
  t.background(g, 1000, 1340); g.fillStyle = t.board.a; g.fillRect(14, 14, 972, 1312);
  keys.forEach((k, i) => { g.save(); g.translate(76 + (i % 8) * 121, 80 + Math.floor(i / 8) * 112); g.scale(0.95, 0.95); paint(g, t, k); g.restore(); });
  keys.forEach((k, i) => { g.save(); g.translate(50 + (i % 16) * 60, 790 + Math.floor(i / 16) * 60); g.scale(0.44, 0.44); paint(g, t, k); g.restore(); });
  g.save(); g.translate(60, 1010); tray(g, t, new Array(24).fill(1).map((_, i) => i === 7 || i === 23 ? 0 : 1), 8, 100); g.restore();
  ['c1', 'c2', 'c1', 'p0', 'lock', 'b1', 'b2'].forEach((k, i) => { const at = (key: string) => { g.save(); g.translate(110 + i * 100, 1060); paint(g, t, key); g.restore(); }; at(k); if (i < 3) at(`p${i}`); if (k === 'lock') at('p3'), at(k); });
  return c.toDataURL('image/png').split(',')[1];
}
/** The link preview and the home screen icon. */
export function picture(what: 'preview' | 'icon') {
  if (what === 'icon') {
    const [c, g] = canvas(512, 512), t = THEMES[0]; const p = g.createLinearGradient(0, 0, 0, 512); p.addColorStop(0, '#ffe9d6'); p.addColorStop(1, '#f58fae'); g.fillStyle = p; g.fillRect(0, 0, 512, 512);
    for (const [q, k, x, y, s, r] of [[THEMES[1], 0, 158, 182, 2.65, -0.15], [THEMES[2], 1, 358, 178, 2.65, 0.15], [t, 1, 256, 332, 3.2, 0]] as const) { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); g.shadowColor = 'rgba(90,20,50,.35)'; g.shadowBlur = 14; g.shadowOffsetY = 8; g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 50, 0, 7); g.fill(); g.shadowColor = 'transparent'; g.scale(0.86, 0.86); q.pieces[k].draw(g); g.restore(); }
    return c.toDataURL('image/png').split(',')[1];
  }
  const [c, g] = canvas(1200, 630);
  THEMES.forEach((t, n) => {
    g.save(); g.beginPath(); const x = n * 300; g.rect(x, 0, 300, 630); g.clip(); g.translate(x, 0); t.background(g, 300, 630); g.restore();
    g.save(); g.translate(x + 18, 290); tray(g, t, new Array(9).fill(1), 3, 88);
    for (let i = 0; i < 9; i++) { const k = [[0, 2, 3, 1, 1, 1, 4, 5, 2], [1, 3, 4, 0, 0, 0, 5, 2, 1], [2, 4, 0, 1, 1, 1, 5, 3, 0], [4, 3, 1, 2, 2, 2, 0, 5, 4]][n][i]; g.save(); g.translate(44 + (i % 3) * 88, 44 + Math.floor(i / 3) * 88); if (i >= 3 && i < 6) { g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.roundRect(-42, -42, 84, 84, 16); g.fill(); } g.scale(0.84, 0.84); paint(g, t, `p${k}`); g.restore(); }
    g.restore();
  });
  g.textAlign = 'center'; g.lineJoin = 'round'; g.font = '900 158px ui-rounded, "SF Pro Rounded", system-ui';
  g.strokeStyle = '#8c2f55'; g.lineWidth = 46; g.strokeText('Thrice Nice', 600, 184);
  g.strokeStyle = '#fffaf1'; g.lineWidth = 34; g.strokeText('Thrice Nice', 600, 180); g.fillStyle = '#d9466f'; g.fillText('Thrice Nice', 600, 180);
  return c.toDataURL('image/png').split(',')[1];
}
