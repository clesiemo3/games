// Draws public/preview.png and public/icon.png from the game's own art: npm run pictures (Mac only).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { armorArt, cat, dogSit, piece } from '../src/art.ts';
const root = new URL('..', import.meta.url).pathname, work = mkdtempSync(join(tmpdir(), 'pillow-'));
execFileSync('swiftc', ['-O', '-o', join(work, 'picture'), join(root, '../scripts/picture.swift')]);
function draw(out, w, h, art) {
  const file = join(work, 'art.svg'); writeFileSync(file, `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${art}</svg>`);
  execFileSync(join(work, 'picture'), [file, join(root, out), String(w), String(h), '6'], { stdio: 'inherit' });
}
const at = (x, y, art, turn = 0, k = 1) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})">${art}</g>`, ink = '#2b2a33';
const words = (x, y, size, text) => `<text x="${x}" y="${y}" font-family="ui-rounded, 'SF Pro Rounded', sans-serif" font-weight="900" font-size="${size}" fill="#ffd257" stroke="${ink}" stroke-width="18" paint-order="stroke" stroke-linejoin="round">${text}</text>`;
/** The living room, floor from y down. */
const room = (w, h, y, stripe) => `<rect width="${w}" height="${h}" fill="#e7d3b4"/>${Array.from({ length: Math.ceil(w / stripe / 3) }, (_, i) => `<rect x="${i * stripe * 3 + stripe}" width="${stripe}" height="${y}" fill="#dfc8a5"/>`).join('')}<rect y="${y}" width="${w}" height="${h - y}" fill="#a87048"/><rect y="${y - 18}" width="${w}" height="18" fill="#fff6e6"/>`;
/** A fort around a dog, its floor at 0. */
const fort = dog => `<ellipse cy="1" rx="92" ry="7" fill="#0000002b"/>${at(0, 0, dog)}${at(-47, -31, piece('tall', 0))}${at(47, -31, piece('tall', 1))}`;
const roof = at(0, -66.5, piece('blanket', 0)) + at(-4, -82, piece('pillow', 0));
const dots = [[52, 486], [92, 446], [138, 412]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${8 + i}" fill="#fff" stroke="${ink}" stroke-width="4"/>`).join('');
draw('public/preview.png', 1200, 630, `${room(1200, 630, 520, 26)}<ellipse cx="860" cy="592" rx="330" ry="30" fill="#c98a6b" stroke="#f2ddb8" stroke-width="7"/>
  ${at(870, 580, fort(dogSit('winston', 1) + armorArt('pan', true, false)) + roof, 0, 4.6)}${dots}${at(398, 366, cat('toby', 'fly'), -8, 4.8)}${words(50, 142, 124, 'Pillow Fort')}`);
draw('public/icon.png', 512, 512, `${room(512, 512, 408, 22)}${at(256, 470, fort(dogSit('winston', 1)) + at(0, -66.5, piece('blanket', 0)), 0, 3.5)}${at(262, 158, cat('toby', 'ball'), -8, 4.2)}`);
rmSync(work, { recursive: true });
