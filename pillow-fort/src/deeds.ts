// Watches a game for the special achievements. No drawing and no rules: it only hears the events that main.ts hears.
import type { Event, Game } from './game.ts';
/** Things one cat has to break for "Spring cleaning". */
export const SWEEP = 7;
export class Deeds {
  private broke = 0; private home = 0; private bare = new Set<string>();
  /** The ids of what was just done, earned before or not. */
  hear(g: Game, e: Event): string[] {
    const f = g.fly && !g.fly.left ? g.fly : null, did: string[] = [];
    if (e.type === 'launch') { this.broke = this.home = 0; this.bare.clear(); }
    if (g.phase !== 'aim' && (e.type === 'break' || e.type === 'clatter') && ++this.broke === SWEEP) did.push('sweep');
    if (e.type === 'clatter') this.bare.add(e.who!);
    if (e.type === 'happy' && g.phase !== 'aim') {
      if (++this.home === 2) did.push('two'); if (this.bare.has(e.who!)) did.push('undressed');
      if (f && e.how === 'lap') { if (f.bounced) did.push('bounce'); if (g.level.wind && f.used < 0) did.push('wind'); if (g.riders.some(b => b.kind === e.who)) did.push('vacuum'); }
    }
    if (e.type === 'won') { if (g.shots === 1 && g.level.room !== 'living') did.push('one-cat'); if (g.level.cats.length - g.shots >= 4) did.push('four-home'); if (!g.broken) did.push('tidy'); }
    return did;
  }
}
