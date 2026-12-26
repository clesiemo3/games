// Draws public/preview.png and public/icon.png from the game's own art: npm run pictures (Mac only).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { catFace, catLying, dogTrot, paw, yarn } from '../src/art.ts';
import { lay } from '../src/levels.ts';
import { COLOURS } from '../src/words.ts';
const root = new URL('..', import.meta.url).pathname, work = mkdtempSync(join(tmpdir(), 'fetch-'));
execFileSync('swiftc', ['-O', '-o', join(work, 'picture'), join(root, '../scripts/picture.swift')]);
function draw(out, w, h, art) {
  const file = join(work, 'art.svg'); writeFileSync(file, `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${art}</svg>`);
  execFileSync(join(work, 'picture'), [file, join(root, out), String(w), String(h), '6'], { stdio: 'inherit' });
}
/** Level n in lights. */
const lights = (n, x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${lay(n - 1).seeds.map(s => `<circle cx="${s.x}" cy="${s.y}" r="17" fill="${COLOURS[s.c]}" opacity=".28"/>`).join('')}${lay(n - 1).seeds.map(s => `<circle cx="${s.x}" cy="${s.y}" r="8.500" fill="${COLOURS[s.c]}"/><circle cx="${s.x - 1.5}" cy="${s.y - 2}" r="4" fill="#fffdf4"/>`).join('')}</g>`;
const words = (x, y, size, text, fill) => `<text x="${x}" y="${y}" font-family="ui-rounded, 'SF Pro Rounded', sans-serif" font-weight="900" font-size="${size}" fill="${fill}" stroke="#131a38" stroke-width="14" paint-order="stroke" stroke-linejoin="round">${text}</text>`;
const night = '<defs><linearGradient id="n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#131a38"/><stop offset="1" stop-color="#3a4a88"/></linearGradient></defs>', stars = Array.from({ length: 60 }, (_, i) => `<circle cx="${(i * i * 71 + i * 397) % 1200}" cy="${(i * i * 37 + i * 211) % 430}" r="${1.2 + i % 3 * 0.7}" fill="#fff" opacity=".5"/>`).join('');
const cat = (x, y, k, mood) => `<g transform="translate(${x} ${y}) scale(${k})">${catLying('midna', mood)}<g transform="translate(24 80)">${paw('midna')}</g><g transform="translate(78 80) rotate(-28)">${paw('midna')}</g></g>`, rim = '<filter id="r" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="0" stdDeviation="2" flood-color="#e6ecff"/></filter>';
draw('public/preview.png', 1200, 630, `${night}${rim}<rect width="1200" height="630" fill="url(#n)"/>${stars}<path d="M0 548Q300 520 620 544T1200 536V630H0Z" fill="#eaf1ff"/>
  ${lights(14, 640, -72, 1.36)}<path d="M-10 262Q240 246 640 258V276Q240 268 -10 282Z" fill="#6d4b3c" stroke="#2b2a33" stroke-width="5"/><path d="M-10 260Q240 244 640 256" stroke="#f4f7ff" stroke-width="11" fill="none" stroke-linecap="round"/>${cat(60, 26, 2.85, 'blep')}
  <path d="M398 330Q500 286 612 318" stroke="#ff9fc0" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="1 15"/><g transform="translate(656 334) scale(3)">${yarn('#ff9fc0')}</g>
  <g transform="translate(700 502) scale(1.85)" filter="url(#r)">${dogTrot(0, 1)}</g>
  ${words(48, 470, 122, 'Good Fetch', '#ffe08a')}`);
draw('public/icon.png', 512, 512, `${night}<rect width="512" height="512" fill="url(#n)"/>${[[60, 70, 'r'], [150, 36, 'y'], [256, 26, 'g'], [362, 36, 'c'], [452, 70, 'p']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="40" fill="${COLOURS[c]}" opacity=".3"/><circle cx="${x}" cy="${y}" r="20" fill="${COLOURS[c]}"/><circle cx="${x - 4}" cy="${y - 5}" r="9" fill="#fffdf4"/>`).join('')}<g transform="translate(62 76)">${catFace('midna', 'blep').replace('<svg', '<svg width="388" height="388"')}</g><g transform="translate(400 414) scale(8)">${yarn('#ff9fc0')}</g>`);
rmSync(work, { recursive: true });
