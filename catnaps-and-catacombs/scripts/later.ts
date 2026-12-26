// What happens after the ending: how deep each kind of player gets, and whether every odd dream can be finished. node scripts/later.ts [hours, 60]
import { STYLES, player } from './player.ts';
import { ODDS } from '../src/dreams.ts';
const hours = Number(process.argv[2]) || 60;
for (const style of STYLES.slice(0, 2)) {
  const p = player(style); let last = 0;
  for (let h = 5; h <= hours; h += 5) { p.play(5, () => false); const s = p.s; console.log(`${style.name} ${h}h: deepest ${s.deep} (+${s.deep - last}), naps ${s.naps}, Dreams ${s.dreamt}, chair ${s.tree.chair ?? 0}, odd ${s.done.length} of ${ODDS.length}: ${s.done.join(' ')}`); last = s.deep; }
}
