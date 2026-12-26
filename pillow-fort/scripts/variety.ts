// Is a level its own? The same opening shots are played in every level, with each cat it has, and what they do is written down: which dogs they send home or undress, and which heavy things they break.
// "without": the share of useful shots that change once the level's new thing (armour, heavy doors, bed, wind; the vacuum parked) is taken out. "nearest": the most similar level, 100% being the same useful shots.
import { HEAVY, LEVELS } from '../src/levels.ts';
import type { CatId, Level } from '../src/levels.ts';
import { newGame, shoot } from '../src/game.ts';
import { dice, randomShot } from '../test/bot.ts';
import { many } from './many.ts';
const only = Number(process.argv[2] ?? 0), r = dice(77), SHOTS = Array.from({ length: 100 }, () => randomShot(r));
function print(level: Level): string[] {
  const out: string[] = []; for (const cat of new Set(level.cats)) SHOTS.forEach((s, i) => { const g = newGame(1, 0, { ...level, cats: [cat as CatId] }), was = g.dogs.map(d => d.armor); shoot(g, { x: s[0], y: s[1] }, s[2], 0, level.vac ? i * 37 % level.vac[2] : 0); g.dogs.forEach((d, k) => { if (d.happy || d.armor !== was[k]) out.push(`${cat} ${i} ${k}${d.happy ? '' : 'a'}`); }); g.parts.forEach((p, k) => { if (p.b.hp <= 0) out.push(`${cat} ${i} ${p.b.kind}`); }); }); return [...new Set(out)];
}
const same = (x: string[], y: string[]) => { const a = new Set(x), b = new Set(y); let n = 0; for (const k of a) if (b.has(k)) n++; return n / Math.max(1, a.size + b.size - n); };
if (only) {
  const l = LEVELS[only - 1], odd = l.room === 'hall', plain: Level = odd ? { ...l, vac: undefined } : { ...l, wind: undefined, wear: undefined, put: l.put.map(p => p[0] === 'bed' ? ['stool', p[1], p[2]] : HEAVY.includes(p[0]) ? ['box', p[1], p[2]] : p) }, mine = print(l), fancy = l.room !== 'living' || l.wear || l.put.some(p => p[0] === 'bed');
  console.log(JSON.stringify({ mine, changed: fancy ? 1 - same(mine, print(plain)) : null }));
} else {
  const all = (await many(import.meta.url, [])).map(t => JSON.parse(t) as { mine: string[]; changed: number | null }); let dry = 0;
  LEVELS.forEach((l, i) => {
    let near = 0, much = -1; all.forEach((p, k) => { const v = k === i ? -1 : same(all[i].mine, p.mine); if (v > much) { much = v; near = k; } }); const c = all[i].changed, bad = much > 0.6 || (c !== null && c < 0.2); if (bad) dry++;
    console.log(`${String(i + 1).padStart(2)} ${l.name.padEnd(24)} useful ${String(all[i].mine.length).padStart(3)}  without ${c === null ? '  -' : `${(c * 100).toFixed(0).padStart(3)}%`}  nearest ${LEVELS[near].name} ${(much * 100).toFixed(0)}%${bad ? '  DRY' : ''}`);
  }); console.log(`${dry} dry`);
}
