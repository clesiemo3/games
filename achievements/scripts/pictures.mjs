// The link preview and home screen icon, from the games' own art.   npm run pictures   (Mac only: ../scripts/picture.swift draws)
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { catPicture, dogPicture } from '../../catnap-quilt/src/art.ts';
import { heroPicture } from '../../paws-and-parapets/src/art-heroes.ts';

const root = new URL('..', import.meta.url).pathname, work = mkdtempSync(join(tmpdir(), 'pictures-'));
execFileSync('swiftc', ['-O', '-o', join(work, 'picture'), join(root, '../scripts/picture.swift')]);
function draw(out, w, h, art) {
  const file = join(work, 'art.svg');
  writeFileSync(file, `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${art}</svg>`);
  execFileSync(join(work, 'picture'), [file, join(root, out), String(w), String(h), '6'], { stdio: 'inherit' });
  console.log(out);
}
const at = (svg, x, y, size) => svg.replace('<svg', `<svg x="${x}" y="${y}" width="${size}" height="${size}"`);
const words = (x, y, size, text, look) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="ui-rounded, 'SF Pro Rounded', sans-serif" font-size="${size}" ${look}>${text}</text>`;
const star = (x, y, r) => `<path d="${Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2, d = i % 2 ? r * 0.45 : r; return `${i ? 'L' : 'M'}${(x + Math.cos(a) * d).toFixed(1)} ${(y + Math.sin(a) * d).toFixed(1)}`; }).join('')}Z" fill="#fbf3e2"/>`;
/** A prize rosette, middle at x y, the round part r across. */
const rosette = (x, y, r) => `<g stroke="#2b2440" stroke-width="${r * 0.04}" stroke-linejoin="round">
  ${[-1, 1].map(s => `<path transform="translate(${x} ${y}) scale(${s} 1)" d="M${r * 0.1} ${r * 0.5} L${r * 0.75} ${r * 0.4} L${r * 0.9} ${r * 1.55} L${r * 0.6} ${r * 1.38} L${r * 0.35} ${r * 1.6} Z" fill="#e8553f"/>`).join('')}
  ${Array.from({ length: 16 }, (_, i) => `<circle cx="${x + Math.cos((i * Math.PI) / 8) * r * 0.82}" cy="${y + Math.sin((i * Math.PI) / 8) * r * 0.82}" r="${r * 0.2}" fill="#f3c969"/>`).join('')}
  <circle cx="${x}" cy="${y}" r="${r * 0.8}" fill="#f3c969" stroke="none"/><circle cx="${x}" cy="${y}" r="${r * 0.64}" fill="#8a5cc2"/></g>${star(x, y, r * 0.46)}`;

draw('public/preview.png', 1200, 630, `<rect width="1200" height="630" fill="#173b3a"/>
  ${words(600, 112, 100, 'Achievements', 'fill="#fbf3e2" font-weight="800"')}
  ${words(600, 166, 34, 'One score for all the games', 'fill="#f3c969" font-weight="700"')}
  ${rosette(600, 350, 150)}
  ${at(heroPicture('wizard', -1, true), 40, 165, 250)}${at(heroPicture('rogue'), 910, 165, 250)}
  ${at(heroPicture('fighter'), 232, 350, 260)}${at(catPicture(1), 70, 420, 190)}
  ${at(dogPicture(0), 730, 380, 230)}${at(catPicture(2), 955, 420, 190)}`);
draw('public/icon.png', 512, 512, `<rect width="512" height="512" fill="#173b3a"/>${rosette(256, 208, 170)}${at(catPicture(0), 152, 292, 208)}`);
