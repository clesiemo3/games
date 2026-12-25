// Draws public/preview.png and public/icon.png with the game itself (Mac only; needs `npm run dev` running and ../../tools/safari-memory.swift).
import { execFileSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const here = new URL('..', import.meta.url).pathname, tool = join(tmpdir(), 'safari-memory');
if (!existsSync(tool)) execFileSync('swiftc', ['-O', '-o', tool, join(here, '../../tools/safari-memory.swift')]);
for (const [file, icon] of [['preview.png', false], ['icon.png', true]]) {
  const out = execFileSync(tool, ['http://localhost:5194/', '--size', '600x600', '--wait', '0', '--js', `return qa.poster(${icon})`], { maxBuffer: 1e8 }).toString();
  const png = Buffer.from(out.match(/data:image\/png;base64,([A-Za-z0-9+/=]+)/)[1], 'base64');
  writeFileSync(join(here, 'public', file), png); console.log(file, `${Math.round(png.length / 1000)} KB`);
}
