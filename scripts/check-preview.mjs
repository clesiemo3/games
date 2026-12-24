// Stops a page going live without a proper link preview.
//   node scripts/check-preview.mjs <built folder> <its live address>
import { existsSync, readFileSync, statSync } from 'node:fs';
const [folder, url] = process.argv.slice(2), problems = [];
const html = readFileSync(`${folder}/index.html`, 'utf8');
const tags = Object.fromEntries([...html.matchAll(/<meta (?:property|name)="((?:og|twitter):[^"]+)" content="([^"]*)"/g)].map(m => [m[1], m[2]]));
const want = { 'og:url': url, 'og:image': `${url}preview.png`, 'og:image:width': '1200', 'og:image:height': '630', 'twitter:card': 'summary_large_image' };
for (const [tag, value] of Object.entries(want)) if (tags[tag] !== value) problems.push(`${tag} should be "${value}", not "${tags[tag] ?? 'missing'}"`);
for (const tag of ['og:title', 'og:description', 'og:image:alt']) if (!tags[tag]) problems.push(`${tag} is missing`);
if (!/<link rel="apple-touch-icon" href="[^"]*icon\.png">/.test(html)) problems.push('the apple-touch-icon link is missing');
for (const [name, w, h] of [['preview.png', 1200, 630], ['icon.png', 512, 512]]) {
  const file = `${folder}/${name}`;
  if (!existsSync(file)) { problems.push(`${name} is missing`); continue; }
  const png = readFileSync(file);
  if (png.readUInt32BE(16) !== w || png.readUInt32BE(20) !== h) problems.push(`${name} should be ${w} by ${h}`);
  if (statSync(file).size > 500_000) problems.push(`${name} is over 500 KB, and some chat apps skip big pictures`);
}
if (problems.length) { console.error(`ERROR: link preview for ${url}\n  ${problems.join('\n  ')}`); process.exit(1); }
console.log(`link preview ok: ${url}`);
