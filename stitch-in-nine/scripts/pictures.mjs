// Draws public/preview.png and public/icon.png from the game's own pictures: npm run pictures (Mac only).
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { get } from '../src/book.ts';
const root = new URL('..', import.meta.url).pathname, work = mkdtempSync(join(tmpdir(), 'stitch-')); mkdirSync(join(root, 'public'), { recursive: true });
execFileSync('swiftc', ['-O', '-o', join(work, 'picture'), join(root, '../scripts/picture.swift')]);
function draw(out, w, h, art) { const file = join(work, 'art.svg'); writeFileSync(file, `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${art}</svg>`); execFileSync(join(work, 'picture'), [file, join(root, out), String(w), String(h), '6'], { stdio: 'inherit' }); }
const tone = (c, by) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, parseInt(c.slice(i, i + 2), 16) + by)).toString(16).padStart(2, '0')).join('');
const cross = (c, x, y, s) => `<rect x="${x}" y="${y}" width="${s + 0.3}" height="${s + 0.3}" fill="${c}" opacity=".6"/><g stroke-linecap="round"><path d="M${x + s * 0.17} ${y + s * 0.17}L${x + s * 0.83} ${y + s * 0.83}" stroke="${tone(c, -26)}" stroke-width="${s * 0.3}"/><path d="M${x + s * 0.17} ${y + s * 0.83}L${x + s * 0.83} ${y + s * 0.17}" stroke="${tone(c, -44)}" stroke-width="${s * 0.36}"/><path d="M${x + s * 0.17} ${y + s * 0.83}L${x + s * 0.83} ${y + s * 0.17}" stroke="${c}" stroke-width="${s * 0.28}"/></g>`;
const patch = (id, x, y, s, cloth = true) => { const p = get(id); return (cloth ? `<rect x="${x}" y="${y}" width="${(p.w + 2) * s}" height="${(p.h + 2) * s}" fill="${p.cloth}"/>` : '') + p.paint.map((c, i) => (c ? cross(c, x + (i % p.w + 1) * s, y + (Math.floor(i / p.w) + 1) * s, s) : '')).join(''); };
const needle = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" fill="none" stroke-linecap="round"><path d="M60 -80C90 -74 104 -30 78 0S60 60 96 66" stroke="#b9393f" stroke-width="5"/><path d="M0 0L60 -80" stroke="#33304a" stroke-width="13"/><path d="M2 -3L59 -79" stroke="#e6eaef" stroke-width="7"/><path d="M52 -70L57 -76" stroke="#33304a" stroke-width="4"/></g>`;
const words = (x, y, size, text, fill) => `<text x="${x}" y="${y}" font-family="ui-rounded, 'SF Pro Rounded', sans-serif" font-weight="900" font-size="${size}" fill="${fill}">${text}</text>`;
const row = (ids, y, s) => { let x = 0; const gap = (1112 - ids.reduce((n, id) => n + (get(id).w + 2) * s, 0)) / (ids.length - 1); return ids.map(id => { const p = get(id), at = 44 + x; x += (p.w + 2) * s + gap; return patch(id, at, y - (p.h + 2) * s, s); }).join(''); };
draw('public/preview.png', 1200, 630, `<rect width="1200" height="630" fill="#51708f"/>${Array.from({ length: 22 }, (_, i) => `<rect x="${i * 56}" width="28" height="630" fill="#fff" opacity=".045"/>`).join('')}<rect x="16" y="16" width="1168" height="598" rx="8" fill="#f1e6cf"/><rect x="26" y="26" width="1148" height="578" rx="4" fill="none" stroke="#b9393f" stroke-width="5" stroke-dasharray="14 9"/>
  ${words(44, 128, 104, 'A Stitch in Nine', '#b9393f')}${words(48, 178, 36, '136 pictures in cross stitch. Follow the numbers.', '#33437c')}${needle(980, 150, 1.05)}
  ${row(['midna', 'winston', 'hatch', 'lene', 'ghost'], 400, 12)}${row(['mimic', 'toby', 'penguin', 'scottie', 'grump'], 594, 10.6)}`);
draw('public/icon.png', 512, 512, `<rect width="512" height="512" fill="#ecdfc3"/>${patch('midna', 16, 34, 32, false)}${needle(372, 474, 1.15)}`);
rmSync(work, { recursive: true });
