// Draws public/preview.png and public/icon.png from the game's own art: npm run pictures (Mac only).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { heroPicture, heroFace } from '../src/art-heroes.ts';
import { foePicture } from '../src/art-foes.ts';
import { KEEP } from '../src/art-world.ts';
const root = new URL('..', import.meta.url).pathname, work = mkdtempSync(join(tmpdir(), 'paws-'));
execFileSync('swiftc', ['-O', '-o', join(work, 'picture'), join(root, '../scripts/picture.swift')]);
function draw(out, w, h, art) {
  const file = join(work, 'art.svg'); writeFileSync(file, `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${art}</svg>`);
  execFileSync(join(work, 'picture'), [file, join(root, out), String(w), String(h)], { stdio: 'inherit' });
}
const at = (svg, x, y, w, h = w, flip = false) => { const s = svg.replace('<svg', `<svg width="${w}" height="${h}"`); return `<g transform="translate(${flip ? x + w : x} ${y})${flip ? ' scale(-1 1)' : ''}">${s}</g>`; };
const keep = '<svg viewBox="-4 -8 128 128">' + KEEP + '</svg>', ink = '#2b2a33';
const words = (x, y, size, text, fill) => `<text x="${x}" y="${y}" font-family="ui-rounded, 'SF Pro Rounded', sans-serif" font-weight="900" font-size="${size}" fill="${fill}">${text}</text>`;
const tufts = Array.from({ length: 34 }, (_, i) => { const x = (i * 397) % 1200, y = 330 + (i * 151) % 290; return `<path d="M${x - 8} ${y - 12}L${x - 2} ${y}L${x} ${y - 16}M${x + 2} ${y}L${x + 10} ${y - 12}" stroke="#5f9148" stroke-width="3.500" fill="none" stroke-linecap="round"/>`; }).join('');
const way = 'M-40 560C180 500 330 610 560 560S880 480 1030 455';
draw('public/preview.png', 1200, 630, `<rect width="1200" height="630" fill="#33284f"/><rect y="300" width="1200" height="330" fill="#93c06c"/><path d="M0 300H1200" stroke="${ink}" stroke-width="7"/>${tufts}
  <path d="${way}" stroke="${ink}" stroke-width="118" fill="none"/><path d="${way}" stroke="#c9a26b" stroke-width="106" fill="none"/><path d="${way}" stroke="#e2c48e" stroke-width="88" fill="none"/>
  ${at(keep, 838, 178, 370)}
  ${words(52, 150, 118, 'Paws &amp; Parapets', '#ffe6a8')}${words(58, 226, 45, 'Brave cats. Cardboard castle. No ads.', '#fbf3e2')}
  ${at(foePicture('winston'), 6, 372, 212)}${at(foePicture('cucumber'), 180, 410, 176)}${at(foePicture('vacuum'), 312, 418, 178)}
  ${at(heroPicture('rogue'), 470, 278, 216, 252, true)}${at(heroPicture('wizard', -1, true), 604, 282, 236, 275, true)}${at(heroPicture('fighter'), 742, 330, 246, 287, true)}`);
draw('public/icon.png', 512, 512, `<rect width="512" height="512" fill="#7b62b8"/><path d="M0 330H512V512H0Z" fill="#d9ab6e"/><path d="M-10 336V262H52V298H104V262H166V298H218V262H294V298H346V262H408V298H460V262H522V336Z" fill="#e3b97e" stroke="${ink}" stroke-width="14" stroke-linejoin="round"/><path d="M0 336H512" stroke="${ink}" stroke-width="10"/><path d="M60 420H190M330 460H450" stroke="#c4935a" stroke-width="12" stroke-linecap="round"/>${at(heroFace('wizard', true), 44, 14, 424, 441)}`);
rmSync(work, { recursive: true });
