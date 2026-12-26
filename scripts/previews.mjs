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

const { build } = await import(join(root, 'as-advertised/node_modules/rolldown/dist/index.mjs'));

// Catnap Quilt
// The trail's chapter patches. Bundled, as the game's own imports have no file endings.
const views = join(work, 'trail-view.mjs');
await build({ input: join(root, 'catnap-quilt/src/trail-view.ts'), output: { file: views, format: 'es' } });
const { patchPicture } = await import(views);
// One patch for each of the 8 chapters, along a stitched path under the quilt.
const spots = Array.from({ length: 8 }, (_, k) => [590 + k * 80, k % 2 ? 582 : 522]);
const trail = `<path d="M${spots.map(p => p.join(' ')).join(' L')}" fill="none" stroke="#f3c969" stroke-width="8" stroke-dasharray="10 16" stroke-linecap="round" stroke-linejoin="round"/>`
  + spots.map(([x, y], k) => `<g transform="rotate(${k % 2 ? 6 : -6} ${x} ${y})"><rect x="${x - 33}" y="${y - 33}" width="66" height="66" rx="9" fill="#fbf3e2"/>${at(patchPicture(k), x - 29, y - 29, 58)}</g>`).join('');
const cats = DEMO.nap.map(i => `<g transform="translate(${(i % 4) * 100} ${Math.floor(i / 4) * 100})">${cat(DEMO.region[i])}</g>`).join('');
const board = quilt(4, DEMO.region, PATCHES).split('<div')[0].replace('</svg>', cats + '</svg>');
draw('catnap-quilt/public/preview.png', 1200, 630, `<rect width="1200" height="630" fill="#173b3a"/>
  <g transform="rotate(-5 880 225)"><rect x="646" y="-9" width="468" height="468" rx="28" fill="#fbf3e2"/>${at(board, 658, 3, 444)}</g>
  ${trail}
  ${words(60, 138, 112, 'Catnap')}${words(60, 244, 112, 'Quilt')}
  ${words(64, 298, 34, 'Find every cat its own patch.', 'fill="#f3c969" font-weight="700"')}
  ${words(64, 358, 42, '80 quilts on a trail,')}${words(64, 406, 42, 'and a new one every day.')}
  ${at(dogPicture(0), 40, 420, 240)}${at(dogPicture(1), 256, 428, 240)}`);
draw('catnap-quilt/public/icon.png', 512, 512, `<rect width="512" height="512" fill="#f3c969"/><rect x="26" y="26" width="460" height="460" rx="60" fill="none" stroke="#fffaf0" stroke-width="10" stroke-dasharray="30 22" stroke-linecap="round"/>${at(catPicture(0), 66, 62, 380)}`);

// The page that lists the games: a collage from all of them, laid out in scripts/cast.ts
const { output } = await build({ input: join(root, 'scripts/cast.ts'), write: false, output: { format: 'iife', minify: true } });
const page = join(work, 'cast.html');
writeFileSync(page, `<body><script>${output[0].code.replaceAll('</script', '<\\/script')}</script>`);
execFileSync(join(work, 'picture'), [page, join(root, 'home/preview.png'), '1200', '630', '6'], { stdio: 'inherit' });
console.log('home/preview.png');
