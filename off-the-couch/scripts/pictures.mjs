// Draws public/preview.png and public/icon.png from the game's own art: npm run pictures (Mac only).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { catArt, couchArt, dogArt } from '../src/art.ts';
import { ROOMS } from '../src/words.ts';
const root = new URL('..', import.meta.url).pathname, work = mkdtempSync(join(tmpdir(), 'couch-'));
execFileSync('swiftc', ['-O', '-o', join(work, 'picture'), join(root, '../scripts/picture.swift')]);
function draw(out, w, h, art) {
  const file = join(work, 'art.svg'); writeFileSync(file, `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${art}</svg>`);
  execFileSync(join(work, 'picture'), [file, join(root, out), String(w), String(h), '6'], { stdio: 'inherit' });
}
const r = ROOMS[0], floor = (w, h) => `<rect width="${w}" height="${h}" fill="${r.floor}"/>${Array.from({ length: Math.ceil(w / 90) }, (_, i) => `<rect x="${i * 90 + 82}" width="5" height="${h}" fill="${r.plank}"/>`).join('')}`;
const c = (x, y, len, way, kind, more = {}) => catArt({ id: 0, x, y, len, way, kind, ...more }), l = { w: 6, h: 5, gaps: [12], turn: true };
const words = (x, y, size, text, fill) => `<text x="${x}" y="${y}" font-family="ui-rounded, 'SF Pro Rounded', sans-serif" font-weight="900" font-size="${size}" fill="${fill}" stroke="#2b2a33" stroke-width="16" paint-order="stroke" stroke-linejoin="round">${text}</text>`;
draw('public/preview.png', 1200, 630, `${floor(1200, 630)}<g transform="translate(556 62) scale(1.66)">${couchArt(l, r)}${c(2, 0, 3, 1, 1)}${c(0, 1, 2, 0, 0)}${c(3, 1, 3, 1, 3)}${c(1, 3, 2, 0, 2, { nap: true })}${c(3, 2, 2, 1, 4)}${c(4, 4, 3, 1, 1)}${c(0, 4, 2, 2, 3)}${c(5, 3, 1, 0, 0, { kit: true })}${dogArt({ x: 2, y: 3, flat: true, who: 0, n: 3 }, 3)}</g>
  ${words(46, 250, 132, 'Off the', '#ffe6a8')}${words(46, 382, 132, 'Couch', '#ffe6a8')}${words(50, 462, 31, 'There is no room for you. Yet.', '#fbf3e2')}`);
draw('public/icon.png', 512, 512, `${floor(512, 512)}<g transform="translate(94 88) scale(2.7)">${couchArt({ w: 2, h: 2, gaps: [11], turn: false }, r)}${c(1, 0, 2, 1, 1)}${c(0, 1, 2, 3, 3)}</g>`);
rmSync(work, { recursive: true });
