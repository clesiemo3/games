// Draws public/preview.png and public/icon.png from the game's own art: npm run pictures (Mac only).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PLANT_ART, longCat, outside, skyDefs, sun } from '../src/art.ts';
const root = new URL('..', import.meta.url).pathname, work = mkdtempSync(join(tmpdir(), 'window-'));
execFileSync('swiftc', ['-O', '-o', join(work, 'picture'), join(root, '../scripts/picture.swift')]);
function draw(out, w, h, art) {
  const file = join(work, 'art.svg'); writeFileSync(file, `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${art}</svg>`);
  execFileSync(join(work, 'picture'), [file, join(root, out), String(w), String(h), '6'], { stdio: 'inherit' });
}
const cat = (kind, x, y, cells, mood = 'shut', way = '') => `<g transform="translate(${x * 60} ${y * 60})">${longCat(kind, cells.split(' ').map(c => [+c[0], +c[1]]), way, mood)}</g>`, spot = (x, y, art) => `<g transform="translate(${x * 60} ${y * 60})">${art}</g>`;
const panes = (w, h) => Array.from({ length: w * h }, (_, i) => `<rect x="${i % w * 60 + 1}" y="${Math.floor(i / w) * 60 + 1}" width="58" height="58" rx="9" fill="#fff" fill-opacity=".17" stroke="#fff" stroke-opacity=".5" stroke-width="1.500"/>`).join('');
const words = (x, y, size, text, fill) => `<text x="${x}" y="${y}" font-family="ui-rounded, 'SF Pro Rounded', sans-serif" font-weight="900" font-size="${size}" fill="${fill}" stroke="#2b2a33" stroke-width="14" paint-order="stroke" stroke-linejoin="round">${text}</text>`;
draw('public/preview.png', 1200, 630, `<defs>${skyDefs(1, 's')}</defs><rect width="1200" height="630" fill="#4a3a52"/><g transform="translate(600 45) scale(1.125)"><rect x="-14" y="-14" width="508" height="508" rx="16" fill="#8a5a3c"/><rect x="-8" y="-8" width="496" height="496" rx="10" fill="#b98056"/>${outside(3, 's').replace('fill="url(#s)"', 'fill="#a9d8f3"')}${panes(8, 8)}${spot(6, 1, sun())}${spot(2, 1, sun())}
  ${cat(3, 0, 4, '30 20 10 00 01')}${cat(2, 4, 4, '00 10 11 21')}${cat(4, 1, 5, '00 10 20')}${spot(4, 5, PLANT_ART)}${cat(5, 0, 6, '00 01 11 21')}${cat(1, 1, 6, '20 10 00', 'shut')}${cat(3, 4, 6, '01 00 10 11', 'shut')}${spot(3, 7, '')}${cat(1, 6, 6, '10 00 01 11', 'shut')}${cat(2, 0, 2, '00 01', 'shut')}</g>
  <g transform="translate(84 352) rotate(-7) scale(1.700)">${longCat(0, [[0, 0], [1, 0], [2, 0], [3, 0]], '', 'blep')}</g>${words(56, 180, 104, 'Window', '#ffe08a')}${words(56, 284, 104, 'Seat', '#ffe08a')}
  <text x="60" y="540" font-family="ui-rounded, 'SF Pro Rounded', sans-serif" font-weight="800" font-size="36" fill="#fbf3e2">Fill a row, and up they get.</text>`);
draw('public/icon.png', 512, 512, `<defs>${skyDefs(3, 'i')}</defs><rect width="512" height="512" fill="#8a5a3c"/><rect x="22" y="22" width="468" height="468" rx="26" fill="#b98056"/><g transform="translate(36 36) scale(2.444)"><rect width="180" height="180" rx="6" fill="#ffdfb8"/>${spot(0, 0, sun())}${cat(1, 0, 0, '20 21 22 12 02', 'head')}${cat(3, 0, 1, '00 10', 'shut')}</g>`);
rmSync(work, { recursive: true });
