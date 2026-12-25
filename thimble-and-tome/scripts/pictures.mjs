// Draws public/preview.png and public/icon.png from the game's own art. Mac only (uses ../scripts/picture.swift).
//   npm run pictures
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { picture } from '../src/art.ts';
import { house } from '../src/house.ts';
import { TASKS } from '../src/story.ts';

const root = new URL('..', import.meta.url).pathname, work = mkdtempSync(join(tmpdir(), 'thimble-'));
execFileSync('swiftc', ['-O', '-o', join(work, 'picture'), join(root, '../scripts/picture.swift')]);
function draw(out, w, h, art) {
  const file = join(work, 'art.svg');
  writeFileSync(file, `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${art}</svg>`);
  execFileSync(join(work, 'picture'), [file, join(root, 'public', out), String(w), String(h)], { stdio: 'inherit' });
  console.log(out);
}
const place = (svg, x, y, size) => svg.replace('<svg', `<svg x="${x}" y="${y}" width="${size}" height="${size}"`);
const words = (x, y, size, text, fill = '#fdf3df', font = "Georgia, serif") => `<text x="${x}" y="${y}" font-family="${font}" font-weight="700" font-size="${size}" fill="${fill}">${text}</text>`;
const tile = (k, n, x, y) => `<rect x="${x}" y="${y}" width="124" height="124" rx="24" fill="#fdf3df" stroke="#432f3f" stroke-width="4"/>${place(picture(k, n), x + 9, y + 9, 106)}`;
const plus = (x, y, t) => words(x, y, 54, t, '#eab040', 'ui-rounded, sans-serif');

draw('preview.png', 1200, 630, `<rect width="1200" height="630" fill="#5a3d55"/>
  <svg x="560" y="0" width="640" height="630" viewBox="-10 -6 740 706" preserveAspectRatio="xMidYMid slice"><rect x="-300" y="-300" width="1500" height="1300" fill="#cfe4e4"/>${house(TASKS.map(t => t.id), 5)}</svg>
  <path d="M560 0V630" stroke="#432f3f" stroke-width="6"/>
  ${words(48, 146, 108, 'Thimble')}${words(48, 262, 108, '<tspan fill="#eab040">&amp;</tspan> Tome')}
  ${words(52, 336, 32, 'Merge thread and books. Mend a library.', '#ecd9c8', 'ui-rounded, sans-serif').replace('font-size="32"', 'font-size="25"')}
  ${tile('floss', 5, 48, 440)}${plus(181, 520, '+')}${tile('floss', 5, 220, 440)}${plus(353, 520, '=')}${tile('floss', 6, 392, 440)}`);
draw('icon.png', 512, 512, `<rect width="512" height="512" fill="#eab040"/><rect x="26" y="26" width="460" height="460" rx="70" fill="none" stroke="#fdf3df" stroke-width="10" stroke-dasharray="30 22" stroke-linecap="round"/>
  ${place(picture('book', 4), 150, 96, 330).replace('<svg', '<g transform="rotate(8 315 260)"><svg') + '</g>'}${place(picture('thread', 3), 28, 150, 300)}`);
