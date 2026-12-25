// Takes the link picture (public/preview.png) and home screen icon (public/icon.png) from the game itself.
//   npm run dev, then in another window: npm run pictures        (Mac only: it uses tools/safari-memory.swift from the games folder)
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { deflateSync, inflateSync } from 'node:zlib';
const root = new URL('..', import.meta.url).pathname, work = mkdtempSync(join(tmpdir(), 'pictures-')), made = join(tmpdir(), 'safari-memory');
const camera = existsSync(made) ? made : join(work, 'safari-memory');
if (camera !== made) execFileSync('swiftc', ['-O', '-o', camera, join(root, '../../tools/safari-memory.swift')]);

/** Drops the last two bits of each colour, which nobody can see and which halves the file. */
function shrink(file) {
  const png = readFileSync(file), w = png.readUInt32BE(16), h = png.readUInt32BE(20), bpp = { 2: 3, 6: 4 }[png[25]];
  if (png[24] !== 8 || !bpp || png[28]) return png;
  const parts = []; for (let i = 8; i < png.length;) { const n = png.readUInt32BE(i); if (png.toString('latin1', i + 4, i + 8) === 'IDAT') parts.push(png.subarray(i + 8, i + 8 + n)); i += n + 12; }
  const raw = inflateSync(Buffer.concat(parts)), row = w * bpp, px = Buffer.alloc(h * row);
  const paeth = (a, b, c) => { const p = a + b - c, x = Math.abs(p - a), y = Math.abs(p - b), z = Math.abs(p - c); return x <= y && x <= z ? a : y <= z ? b : c; };
  for (let y = 0; y < h; y++) for (let x = 0, f = raw[y * (row + 1)]; x < row; x++) {
    const i = y * row + x, a = x >= bpp ? px[i - bpp] : 0, b = y ? px[i - row] : 0, c = x >= bpp && y ? px[i - row - bpp] : 0;
    px[i] = raw[y * (row + 1) + 1 + x] + [0, a, b, (a + b) >> 1, paeth(a, b, c)][f];
  }
  const rgb = Buffer.alloc(w * h * 3); for (let i = 0; i < w * h; i++) for (let k = 0; k < 3; k++) rgb[i * 3 + k] = Math.min(255, Math.round(px[i * bpp + k] / 4) * 4);
  const line = w * 3, out = Buffer.alloc(h * (line + 1));
  for (let y = 0; y < h; y++) {
    let best = null, least = Infinity;
    for (const f of [0, 1, 2, 4]) {
      const t = Buffer.alloc(line + 1); t[0] = f; let sum = 0;
      for (let x = 0; x < line; x++) { const i = y * line + x, a = x >= 3 ? rgb[i - 3] : 0, b = y ? rgb[i - line] : 0, c = x >= 3 && y ? rgb[i - line - 3] : 0; const v = (rgb[i] - (f === 1 ? a : f === 2 ? b : f === 4 ? paeth(a, b, c) : 0)) & 255; t[x + 1] = v; sum += v < 128 ? v : 256 - v; }
      if (sum < least) { least = sum; best = t; }
    }
    best.copy(out, y * (line + 1));
  }
  const table = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const chunk = (type, data) => { const b = Buffer.concat([Buffer.from(type, 'latin1'), data]), n = Buffer.alloc(4), s = Buffer.alloc(4); let c = 0xffffffff; for (const v of b) c = table[(c ^ v) & 255] ^ (c >>> 8); n.writeUInt32BE(data.length); s.writeUInt32BE((c ^ 0xffffffff) >>> 0); return Buffer.concat([n, b, s]); };
  const size = Buffer.alloc(13); size.writeUInt32BE(w, 0); size.writeUInt32BE(h, 4); size[8] = 8; size[9] = 2;
  return Buffer.concat([png.subarray(0, 8), chunk('IHDR', size), chunk('IDAT', deflateSync(out, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
for (const [name, size] of [['preview', '600x315'], ['icon', '256x256']]) {
  const file = join(work, `${name}.png`);
  execFileSync(camera, ['http://localhost:5193/', '--size', size, '--js', `await qa.poster('${name}')`, '--wait', '0.5', '--shot', file]);
  const small = shrink(file); writeFileSync(join(root, 'public', `${name}.png`), small);
  console.log(`public/${name}.png ${small.readUInt32BE(16)} by ${small.readUInt32BE(20)}, ${Math.round(small.length / 1000)} KB`);
}
