// The small map of a big stage: what has been on screen, the walls, the large things to know places by, and where the hole is.
import { SQUARE, type Run } from './game.ts';
import type { Body } from './physics.ts';

const FLOOR: Record<string, string> = { water: '#6cc3dc', soil: '#a3774e', sand: '#ecd9a8', stone: '#b9b6c0', rug: '#c46a78', snow: '#ffffff', grass: '#7fb562', ice: '#a9e4fb' };
export function drawMap(e: HTMLCanvasElement, run: Run, ground: string, wall: string, noted: Set<Body>, names = false) {
  const { w, d } = run.stage, k = e.width / w, c = e.getContext('2d'), at = (x: number, z: number): [number, number] => [(x + w / 2) * k, (z + d / 2) * k];
  const seen = (x: number, z: number) => !!run.seen[Math.min(run.rows - 1, Math.max(0, Math.floor((z + d / 2) / SQUARE))) * run.cols + Math.min(run.cols - 1, Math.max(0, Math.floor((x + w / 2) / SQUARE)))];
  if (!c) return; // Safari can refuse when memory is short: play on without the map
  c.clearRect(0, 0, e.width, e.height); c.save();
  // Only the squares seen so far let the picture through.
  c.beginPath(); for (let i = 0; i < run.seen.length; i++) if (run.seen[i]) c.rect(i % run.cols * SQUARE * k - 0.5, Math.floor(i / run.cols) * SQUARE * k - 0.5, SQUARE * k + 1, SQUARE * k + 1);
  c.clip();
  c.fillStyle = ground; c.fillRect(0, 0, e.width, e.height);
  for (const f of [...run.stage.floors ?? [], ...(run.stage.ice ?? []).map(p => ({ look: 'ice', x: p.x, z: p.z, w: p.r * 2, d: p.r * 2, round: true }))]) { const [x, y] = at(f.x, f.z); c.fillStyle = FLOOR[f.look]; c.beginPath(); if (f.round) c.ellipse(x, y, f.w / 2 * k, f.d / 2 * k, 0, 0, 7); else c.rect(x - f.w / 2 * k, y - f.d / 2 * k, f.w * k, f.d * k); c.fill(); }
  c.fillStyle = wall; for (const r of run.stage.walls) { const [x, y] = at(r.x0, r.z0); c.fillRect(x, y, Math.max(2, (r.x1 - r.x0) * k), Math.max(2, (r.z1 - r.z0) * k)); }
  c.fillStyle = 'rgba(42,36,64,.62)'; for (const b of run.world.bodies) if (!b.gone && b.kind.size >= 5) { const [x, y] = at(b.x, b.z); c.beginPath(); if (b.kind.shape === 'can') c.arc(x, y, b.hx * k, 0, 7); else c.rect(x - b.hx * k, y - b.hz * k, b.hx * 2 * k, b.hz * 2 * k); c.fill(); }
  c.restore();
  if (names) {
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; const size = e.width / 23; c.font = `800 ${size}px ui-rounded, system-ui, sans-serif`;
    for (const z of run.stage.zones ?? []) if (seen(z.x, z.z)) { const words = z.name.replace(/^The /, '').split(' '), lines: string[] = []; for (const t of words) if (lines.length && (lines.at(-1) + ' ' + t).length < 9) lines[lines.length - 1] += ' ' + t; else lines.push(t); const [x, y] = at(z.x, z.z); lines.forEach((t, i) => { const h = y + (i - (lines.length - 1) / 2) * size * 1.05; c.lineWidth = size * 0.3; c.strokeStyle = 'rgba(255,250,240,.9)'; c.strokeText(t, x, h); c.fillStyle = '#2a2440'; c.fillText(t, x, h); }); }
  }
  // Wanted things that were still too big when the hole got there.
  for (const b of noted) if (!b.gone && !b.falling) { const [x, y] = at(b.x, b.z); c.beginPath(); c.arc(x, y, e.width * 0.026, 0, 7); c.fillStyle = '#ffc53d'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#2a2440'; c.stroke(); }
  const [x, y] = at(run.hole.x, run.hole.z); c.beginPath(); c.arc(x, y, Math.max(e.width * 0.036, run.hole.r * k), 0, 7); c.fillStyle = '#2a2440'; c.fill(); c.lineWidth = e.width * 0.022; c.strokeStyle = '#fff'; c.stroke();
}
