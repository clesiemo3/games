// Measures every picture and writes src/tuned.ts: npm run measure. With a folder as argument it also draws sheets of finished pictures there.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { hardness, person, reason, shape } from '../src/logic.ts';
import { CLOTH, SAMPLERS, THREAD, type Picture } from '../src/pictures.ts';
const root = new URL('..', import.meta.url).pathname, isOn = (c: string) => (c >= 'A' && c <= 'Z' ? 1 : 0);
function solve(a: string[]) { const on = a.flatMap(r => [...r].map(isOn)), s = shape(a[0].length, a.length, on), r = reason(s, on.map(() => -1)); return { s, r, left: r.g.filter(v => v < 0).length }; }
/** Looks for a few coloured squares that can change between stitched and filled in, which leaves the finished picture as it is. */
export function repair(art: string[]): { art: string[]; changes: number } | null {
  let a = art, now = solve(a), changes = 0;
  while (now.left && changes < 8) {
    let best: string[] | null = null, least = now.left;
    now.r.g.forEach((v, i) => { const w = a[0].length, y = Math.floor(i / w), x = i % w, c = a[y][x]; if (v >= 0 && (x + y) % 2 || c === '.') return; const next = [...a]; next[y] = a[y].slice(0, x) + (isOn(c) ? c.toLowerCase() : c.toUpperCase()) + a[y].slice(x + 1); const left = solve(next).left; if (left < least) { least = left; best = next; } });
    if (!best) return null; a = best; now = solve(a); changes++;
  }
  return now.left ? null : { art: a, changes };
}
const draw = (p: Picture, k: number) => `<rect width="${p.art[0].length * k + k}" height="${p.art.length * k + k}" fill="${CLOTH[p.cloth]}"/>` + p.art.map((r, y) => [...r].map((c, x) => (c === '.' ? '' : `<rect x="${(x + 0.5) * k}" y="${(y + 0.5) * k}" width="${k + 0.3}" height="${k + 0.3}" fill="${THREAD[c.toUpperCase()]}"/>`)).join('')).join('');
const out: string[] = [], flips: string[] = [], ids = new Set<string>(); let bad = 0, total = 0;
for (const s of SAMPLERS) {
  const rows: [string, number, number, number][] = [];
  for (const p of s.pictures) {
    total++; if (ids.has(p.id)) { console.log('SAME ID', p.id); bad++; } ids.add(p.id);
    if (!p.art.every(r => r.length === p.art[0].length) || p.art.length > 15 || p.art[0].length > 15) { console.log('SHAPE', p.id, p.art.map(r => r.length).join(' ')); bad++; continue; }
    const wrong = p.art.join('').match(/[^.A-Za-z]/); if (wrong) { console.log('LETTER', p.id); bad++; continue; }
    let { s: sh, r, left } = solve(p.art); const fix = left ? repair(p.art) : null;
    if (fix) { const was = p.art.join(''), now = fix.art.join(''); flips.push(`${p.id}: [${[...was].flatMap((c, i) => (c !== now[i] ? [i] : [])).join(', ')}]`); console.log('  changed', p.id, fix.changes); ({ s: sh, r } = solve(fix.art)); }
    else if (left) { bad++; console.log('STUCK', p.id, `${left} squares\n` + p.art.map((l, y) => [...l].map((c, x) => (r.g[y * sh.w + x] < 0 ? c === '.' ? '?' : c : '·')).join('')).join('\n')); }
    const most = Math.max(...sh.rows.map(x => x.length)); if (most > 6) console.log('MANY NUMBERS', p.id, most);
    rows.push([p.id, r.rounds, person(sh).effort, hardness(sh, r.rounds)]);
  }
  const by = SAMPLERS.indexOf(s) < 4 ? 3 : 2; rows.sort((a, b) => a[by] - b[by]); // the first four keep the order they had, by rounds and size 
  if (s.id === 'scraps') rows.sort((a, b) => +(b[0] === 'heart') - +(a[0] === 'heart')); // the lesson comes first
  out.push(`  '${s.id}': [${rows.map(r => `['${r[0]}', ${r[1]}, ${r[2]}]`).join(', ')}],`); console.log(s.id.padEnd(10), rows.map(r => `${r[0]} ${r[2]}`).join(', '), '| median', rows.map(r => r[2]).sort((a, b) => a - b)[rows.length >> 1]);
}
console.log(total, 'pictures,', bad, 'to fix');
if (!bad) writeFileSync(join(root, 'src/tuned.ts'), `// Written by npm run measure: do not edit. Each picture with its rounds of looking and its difficulty (person in logic.ts), easiest first.\nexport const ORDER: Record<string, [id: string, rounds: number, hard: number][]> = {\n${out.join('\n')}\n};\n// Squares that swap between stitched and filled in, so that reasoning is always enough. The finished picture is the same.\nexport const FLIP: Record<string, number[]> = { ${flips.join(', ')} };\n`);
const to = process.argv[2];
if (to) {
  mkdirSync(to, { recursive: true }); const tool = join(to, 'picture'); if (!existsSync(tool)) execFileSync('swiftc', ['-O', '-o', tool, join(root, '../scripts/picture.swift')]);
  const only = process.argv.slice(3);
  for (const s of SAMPLERS) { if (only.length && !only.includes(s.id)) continue; const k = 12, W = 6 * 215, H = Math.ceil(s.pictures.length / 6) * 235; writeFileSync(join(to, s.id + '.svg'), `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#fff"/>${s.pictures.map((p, i) => `<g transform="translate(${(i % 6) * 215 + 8} ${Math.floor(i / 6) * 235 + 24})">${draw(p, k)}<text y="-6" font-size="16">${p.id}</text></g>`).join('')}</svg>`); execFileSync(tool, [join(to, s.id + '.svg'), join(to, s.id + '.png'), String(W), String(H)]); }
}
