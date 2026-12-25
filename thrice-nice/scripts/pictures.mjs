// Draws public/preview.png and public/icon.png from the game's own art.
//   npm run dev, then in another window: npm run pictures        (Mac only)
// The drawing code is `picture` in src/qa.ts. It runs in Safari's engine through safari-memory, a small tool kept
// next to this repo in tools/safari-memory.swift. Without it, run qa.picture('icon') in the dev page's console and decode the text.
import { execFileSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const tool = join(tmpdir(), 'safari-memory'), source = new URL('../../../tools/safari-memory.swift', import.meta.url).pathname;
if (!existsSync(tool)) execFileSync('swiftc', ['-O', '-o', tool, source], { stdio: 'inherit' });
for (const what of ['preview', 'icon']) {
  const text = execFileSync(tool, ['http://localhost:5192/', '--js', `return qa.picture('${what}')`, '--wait', '0'], { maxBuffer: 1e8 }).toString();
  const png = Buffer.from(/^result: (\S+)$/m.exec(text)[1], 'base64');
  writeFileSync(new URL(`../public/${what}.png`, import.meta.url), png);
  console.log(`${what}.png ${png.readUInt32BE(16)}x${png.readUInt32BE(20)}, ${Math.round(png.length / 1000)} KB`);
}
