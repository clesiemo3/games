// Draws the pictures that show when a link is texted, plus home screen icons, from the games' own art.
//   node scripts/previews.mjs        (Mac only: scripts/picture.swift does the drawing)
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { quilt, cat, catPicture, dogPicture, DEMO } from '../catnap-quilt/src/art.ts';
import { PATCHES } from '../catnap-quilt/src/puzzle.ts';

const root = new URL('..', import.meta.url).pathname, work = mkdtempSync(join(tmpdir(), 'previews-'));
execFileSync('swiftc', ['-O', '-o', join(work, 'picture'), join(root, 'scripts/picture.swift')]);
function draw(out, w, h, art) {
  const file = join(work, 'art.svg');
  writeFileSync(file, `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${art}</svg>`);
  execFileSync(join(work, 'picture'), [file, join(root, out), String(w), String(h)], { stdio: 'inherit' });
  console.log(out);
}
const at = (svg, x, y, size) => svg.replace('<svg', `<svg x="${x}" y="${y}" width="${size}" height="${size}"`);
const words = (x, y, size, text, look = 'fill="#fbf3e2" font-weight="800"') => `<text x="${x}" y="${y}" font-family="ui-rounded, 'SF Pro Rounded', sans-serif" font-size="${size}" ${look}>${text}</text>`;

// Catnap Quilt
const cats = DEMO.nap.map(i => `<g transform="translate(${(i % 4) * 100} ${Math.floor(i / 4) * 100})">${cat(DEMO.region[i])}</g>`).join('');
const board = quilt(4, DEMO.region, PATCHES).split('<div')[0].replace('</svg>', cats + '</svg>');
draw('catnap-quilt/public/preview.png', 1200, 630, `<rect width="1200" height="630" fill="#173b3a"/>
  <g transform="rotate(-5 860 315)"><rect x="538" y="-26" width="684" height="684" rx="36" fill="#fbf3e2"/>${at(board, 556, -8, 648)}</g>
  ${words(60, 170, 116, 'Catnap')}${words(60, 286, 116, 'Quilt')}
  ${words(64, 346, 34, 'Find every cat its own patch.', 'fill="#f3c969" font-weight="700"')}
  ${at(dogPicture(0), 40, 392, 270)}${at(dogPicture(1), 270, 402, 270)}`);
draw('catnap-quilt/public/icon.png', 512, 512, `<rect width="512" height="512" fill="#f3c969"/><rect x="26" y="26" width="460" height="460" rx="60" fill="none" stroke="#fffaf0" stroke-width="10" stroke-dasharray="30 22" stroke-linecap="round"/>${at(catPicture(0), 66, 62, 380)}`);

// The page that lists the games: a collage from all of them, laid out in scripts/cast.ts
const { build } = await import(join(root, 'as-advertised/node_modules/rolldown/dist/index.mjs'));
const { output } = await build({ input: join(root, 'scripts/cast.ts'), write: false, output: { format: 'iife', minify: true } });
const page = join(work, 'cast.html');
writeFileSync(page, `<body><script>${output[0].code.replaceAll('</script', '<\\/script')}</script>`);
execFileSync(join(work, 'picture'), [page, join(root, 'home/preview.png'), '1200', '630', '6'], { stdio: 'inherit' });
console.log('home/preview.png');
