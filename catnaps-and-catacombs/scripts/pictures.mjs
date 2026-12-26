// Draws public/preview.png and public/icon.png from the game's own art: npm run pictures (Mac only).
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { heroFace, heroPicture } from '../../paws-and-parapets/src/art-heroes.ts';
import { foePicture } from '../src/art-monsters.ts';
import { roomPicture } from '../src/art-world.ts';
const root = new URL('..', import.meta.url).pathname, work = mkdtempSync(join(tmpdir(), 'catacombs-')), ink = '#2b2a33';
mkdirSync(join(root, 'public'), { recursive: true });
execFileSync('swiftc', ['-O', '-o', join(work, 'picture'), join(root, '../scripts/picture.swift')]);
function draw(out, w, h, art) {
  const file = join(work, 'art.svg'); writeFileSync(file, `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${art}</svg>`);
  execFileSync(join(work, 'picture'), [file, join(root, out), String(w), String(h), '6'], { stdio: 'inherit' });
}
const at = (svg, x, y, w, h = w) => `<g transform="translate(${x} ${y})">${svg.replace('<svg', `<svg width="${w}" height="${h}"`)}</g>`;
const shade = (x, y, r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.2}" fill="#1d1430" opacity=".32"/>`;
const words = (x, y, size, text, fill) => `<text x="${x}" y="${y}" font-family="ui-rounded, 'SF Pro Rounded', sans-serif" font-weight="900" font-size="${size}" fill="${fill}" stroke="#241a3b" stroke-width="${size * 0.14}" paint-order="stroke" stroke-linejoin="round">${text}</text>`;
draw('public/preview.png', 1200, 630, `${at(roomPicture(7), 0, -120, 1200, 750)}<rect width="1200" height="236" fill="#291f42" opacity=".78"/>
  ${words(46, 126, 104, 'Catnaps &amp; Catacombs', '#ffe6a8')}${words(52, 200, 45, 'They explore, even while you nap. No ads.', '#fbf3e2')}
  ${shade(110, 592, 74)}${shade(270, 606, 78)}${shade(430, 606, 84)}${at(heroPicture('cleric'), 0, 350, 214, 242)}${at(heroPicture('wizard'), 150, 344, 232, 262)}${at(heroPicture('fighter'), 308, 338, 238, 269)}
  ${shade(614, 604, 62)}${shade(748, 604, 56)}${shade(985, 608, 170)}${at(foePicture('goblin'), 520, 418, 186, 189)}${at(foePicture('skeleton'), 660, 424, 178, 181)}${at(foePicture('cinder'), 786, 238, 372, 378)}`);
draw('public/icon.png', 512, 512, `<rect width="512" height="512" fill="#5a4a8c"/><path d="M96 512V250A160 160 0 0 1 416 250V512Z" fill="#241a3b" stroke="${ink}" stroke-width="16"/><path d="M0 440H512V512H0Z" fill="#8a7bb8"/><path d="M0 440H512" stroke="${ink}" stroke-width="12"/>
  <path d="M428 34Q356 40 356 108Q362 176 434 170Q466 164 478 134Q418 146 404 98Q398 58 428 34Z" fill="#f3d98a" stroke="${ink}" stroke-width="11" stroke-linejoin="round"/>${at(heroFace('fighter'), 40, 66, 400, 416)}`);
rmSync(work, { recursive: true });
