// Reads and writes the two cast lists. The public one is in the repo; the private one is beside the repo, never in it.
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), outside = dirname(dirname(here)); // the folder that holds the repo
export const FILES = { public: join(here, 'characters.json'), private: join(outside, 'cast-private.json'), backups: join(outside, 'cast-backups') };
export const KINDS = ['cat', 'dog', 'person', 'toy', 'monster', 'thing'];
export const TRAITS = ['sleepy', 'playful', 'sneaky', 'brave', 'calm', 'loud', 'hungry', 'fluffy', 'clever', 'cosy', 'bossy', 'tiny', 'big'];

export function list(file) {
  if (!existsSync(file)) return [];
  return JSON.parse(readFileSync(file, 'utf8')).characters; // a damaged list throws, so it is never written over
}
export const all = (files = FILES) => [...list(files.public), ...list(files.private).map(c => ({ ...c, private: true }))];

function write(file, characters, backups) {
  if (existsSync(file)) { mkdirSync(backups, { recursive: true }); copyFileSync(file, join(backups, basename(file) + '.bak')); }
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify({ characters }, null, 1) + '\n');
  renameSync(tmp, file);
}

const text = (v, name, max, need) => {
  if (v === undefined || v === null) v = '';
  if (typeof v !== 'string') throw new Error(`${name} must be text`);
  const t = v.replace(/[\u0000-\u001f\u007f<>]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (t.length > max) throw new Error(`${name} is longer than ${max} letters`);
  if (need && !t) throw new Error(`${name} is needed`);
  return t;
};
/** Builds a clean entry from what the form sent, keeping nothing it was not asked for. */
export function clean(input) {
  if (!input || typeof input !== 'object') throw new Error('Nothing to save');
  const name = text(input.name, 'Name', 30, true);
  if (!KINDS.includes(input.kind)) throw new Error('Pick a kind');
  if (typeof input.real !== 'boolean') throw new Error('Say whether this one is real or made up');
  if (typeof input.private !== 'boolean') throw new Error('Say whether to keep it private');
  const c = { id: '', name, kind: input.kind, real: input.real, personality: text(input.personality, 'Personality', 200, true), looks: text(input.looks, 'Looks', 300, true),
    traits: Array.isArray(input.traits) ? TRAITS.filter(t => input.traits.includes(t)) : [], rules: [], appears: [], next: [] };
  if (input.pronoun) {
    if (!['she', 'he', 'they'].includes(input.pronoun)) throw new Error('Pick she, he or they');
    c.pronoun = input.pronoun;
  }
  const notes = text(input.notes, 'Notes', 600, false);
  if (notes) c.notes = notes;
  if ((c.kind === 'cat' || c.kind === 'dog') && input.coat) {
    const max = c.kind === 'cat' ? 9 : 2, coat = input.coat;
    if (!Number.isInteger(coat.base) || coat.base < 0 || coat.base > max) throw new Error('Pick a coat');
    c.coat = { base: coat.base };
    for (const k of c.kind === 'cat' ? ['fur', 'marks', 'eye', 'white'] : ['fur', 'collar']) if (coat[k] !== undefined) {
      if (!/^#[0-9a-f]{6}$/i.test(coat[k])) throw new Error('Colours look like #a1b2c3');
      c.coat[k] = coat[k].toLowerCase();
    }
  }
  return { c, hidden: input.private };
}
export function add(input, files = FILES) {
  const { c, hidden } = clean(input), file = hidden ? files.private : files.public, everyone = all(files);
  if (everyone.some(x => x.name.toLowerCase() === c.name.toLowerCase())) throw new Error(`There is already a ${c.name}`);
  const slug = c.name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'friend';
  for (let n = 1; ; n++) { c.id = n > 1 ? `${slug}-${n}` : slug; if (!everyone.some(x => x.id === c.id)) break; }
  c.added = new Date().toISOString().slice(0, 10);
  write(file, [...list(file), c], files.backups);
  return { ...c, ...(hidden && { private: true }) };
}
/** Only what was added through the form can be removed here. */
export function remove(id, files = FILES) {
  for (const file of [files.public, files.private]) {
    const have = list(file);
    if (have.some(c => c.id === id && c.added)) { write(file, have.filter(c => c.id !== id), files.backups); return true; }
  }
  return false;
}
