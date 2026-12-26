// A signed-in player's saves from the account, only ever read. Looking from a new phone then shows the whole score.
import { call } from '../../shared/sync.ts';
import { parse } from './tally.ts';

export type Cloud = { saves: Record<string, object | null>; trouble: '' | 'out' | 'some' | 'all' };
/** `ask` is for the tests. */
export async function fromAccount(service: string, token: string, games: string[], ask: typeof call = call): Promise<Cloud> {
  const saves: Cloud['saves'] = {}; let failed = 0, out = false;
  await Promise.all(games.map(async game => {
    try { saves[game] = parse((await ask(service, 'GET', '/saves/' + game, token))?.data); } catch (e) {
      const status = (e as { status?: number } | null)?.status;
      if (status === 401) out = true; else if (status !== 404) failed++; // 404: the service does not know this game yet
    }
  }));
  return { saves, trouble: out ? 'out' : !failed ? '' : failed === games.length ? 'all' : 'some' };
}
