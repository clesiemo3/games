// Prints how long each kind of player takes to reach each area, each nap and each new thing: npm run pace [hours of play, 25]
import { STYLES, player } from './player.ts';
const hours = Number(process.argv[2]) || 25, time = (m: number) => `${Math.floor(m / 60)}h${String(Math.round(m % 60)).padStart(2, '0')}`;
for (const style of STYLES) {
  const t = Date.now(), p = player(style), log = p.play(hours), s = p.s;
  console.log(`\n== ${style.name}: ${style.session} min on, ${style.gap} off, ${style.taps} taps a second`);
  console.log('areas done  ' + Object.entries(log.areas).map(([a, [m, c]]) => `${a}: ${time(m)}${style.gap ? ` (day ${(c / 1440 + 1).toFixed(1)})` : ''}`).join('  '));
  console.log('naps        ' + log.naps.map(n => `${time(n.at)} fl ${n.floor}`).join('  '));
  console.log('new things  ' + Object.entries(log.opens).map(([n, m]) => `${n} ${time(m)}`).join(', '));
  console.log(`${s.ended ? 'finished' : 'NOT finished'}, deepest ${s.deep}, Dreams ${s.dreamt}, things ${Object.keys(s.gear).length}, friends ${Object.keys(s.slept).length}, odd ${s.done.join(' ')}, levels ${p.g.cats.map(c => c.level).join(' ')}, losses ${s.stats.losses}, ${Date.now() - t} ms`);
}
