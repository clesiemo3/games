// Plays every stage with the automatic player, a random wanderer and a careless mower, and prints how each did.
//   npm run balance            all stages      node scripts/balance.ts 7 8      just some
import { Bot, Mower, Wanderer } from '../src/bot.ts';
import { faults, Run } from '../src/game.ts';
import { COUNT, daily, stage } from '../src/stages.ts';
import type { Stage } from '../src/layout.ts';

const go = (run: Run, p: { step(): void }) => { while (!run.over && run.clock < 600) p.step(); return run; };
const only = process.argv.slice(2).filter(a => /^\d+$/.test(a)).map(Number);
function report(name: string, s: Stage) {
  const bad = faults(s); for (const b of bad.slice(0, 6)) console.log('   fault:', b);
  const free = new Run(s, {}, true); go(free, new Bot(free));
  const run = new Run(s); go(run, new Bot(run));
  const calm = new Run(s); go(calm, new Bot(calm, 0.6, s.search ? 0.7 : 1));
  let lucky = 0; const times = s.search ? 1 : 6; for (let i = 0; i < times; i++) { const w = new Run(s); if (go(w, new Wanderer(w, 90 + i)).over === 'won') lucky++; }
  const m = new Run(s); go(m, new Mower(m));
  console.log(`${name.padEnd(24)} things ${String(s.puts.length).padStart(3)}  limit ${s.time}  untimed ${free.over === 'won' ? free.clock.toFixed(0) : 'STUCK ' + JSON.stringify(free.need) + ' size ' + free.hole.size}s  bot ${run.over} left ${run.time.toFixed(0)}s (${Math.round(run.time / s.time * 100)}%) ${run.stars}* bombs ${run.bombs}  slow bot ${calm.over} ${calm.time.toFixed(0)}s ${calm.stars}*  wanderer ${lucky}/${times}  mower ${m.over} ${m.time.toFixed(0)}s bombs ${m.bombs}${s.search ? `  looked round ${Math.round(run.explored * 100)}%, arrows ${run.aided}/${calm.aided}` : ''}`);
}
for (let n = 1; n <= COUNT; n++) if (!only.length || only.includes(n)) { const s = stage(n); report(`${n} ${s.name}`, s); }
if (process.argv.includes('daily')) for (let i = 1; i <= 20; i++) { const day = `2027-01-${String(i).padStart(2, '0')}`, s = daily(day); report(`${day} ${s.theme}`, s); }
