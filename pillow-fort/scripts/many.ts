// Runs a script once for each level, six at a time, and prints what they say in order. Keeps every measuring script under a minute or so.
import { execFile } from 'node:child_process';
import { LEVELS } from '../src/levels.ts';
/** `args` are the numbers for the script; the level comes last. */
export async function many(url: string, args: (string | number)[]): Promise<string[]> {
  const out: string[] = []; let next = 0;
  const work = async () => { while (next < LEVELS.length) { const i = next++; out[i] = await new Promise<string>((ok, no) => execFile(process.execPath, [new URL(url).pathname, ...args.map(String), String(i + 1)], { maxBuffer: 1e8 }, (e, text) => e ? no(e) : ok(text.trimEnd()))); } };
  await Promise.all(Array.from({ length: 6 }, work)); return out;
}
