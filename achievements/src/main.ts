import { SCORES, TOTAL } from '../../shared/feats.ts';
import { find } from '../../shared/sync.ts';
import { GAMES } from './games.ts';
import { parse, tally, score, title, ribbons, closest, scores, type Game, type Row } from './tally.ts';
import { fromAccount, type Cloud } from './cloud.ts';

const stored = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
// Text only ever goes in as text: a save may hold anything.
function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...inside: (Node | string)[]) {
  const e = document.createElement(tag); if (cls) e.className = cls; e.append(...inside); return e;
}
const link = (href: string, text: string, cls = '') => { const a = el('a', cls, text); a.href = href; return a; };
function bar(have: number, need: number, label: string) {
  const b = el('div', 'bar', el('i'));
  b.setAttribute('role', 'progressbar'); b.setAttribute('aria-label', label); b.setAttribute('aria-valuemin', '0'); b.setAttribute('aria-valuemax', String(need)); b.setAttribute('aria-valuenow', String(have));
  (b.firstChild as HTMLElement).style.width = `${need ? Math.min(100, (have / need) * 100) : 0}%`;
  return b;
}
const num = (n: number) => n.toLocaleString('en-US');
const words = (r: Row) => (r.feat.secret && !r.got ? 'A secret. Keep playing.' : r.feat.how);

function item(r: Row) {
  const name = el('b', '', r.feat.name);
  if (r.feat.special) { const star = el('span', 'star', ' ✦'); star.title = 'Special challenge'; star.setAttribute('aria-label', 'special challenge'); name.append(star); }
  const text = el('span', '', name, el('small', '', words(r) + (!r.got && !r.feat.secret && r.need ? ` (${num(r.have)} of ${num(r.need)})` : '')));
  const mark = el('span', 'mark', r.got ? '🏆' : '○'); mark.setAttribute('aria-label', r.got ? 'Earned' : 'Not yet');
  return el('li', r.got ? 'got' : '', mark, text, el('span', 'worth', String(r.feat.points)));
}

function card(g: Game, open: Set<string>) {
  const id = g.list.game, at = `../${id}/`, pic = el('img'), shot = link(at, '', 'shot');
  pic.src = at + 'preview.png'; pic.alt = ''; pic.width = 1200; pic.height = 630; pic.loading = 'lazy';
  pic.onerror = () => shot.remove();
  shot.tabIndex = -1; shot.setAttribute('aria-hidden', 'true'); shot.append(pic);
  const body = el('div', 'text', el('h2', '', g.list.title),
    el('p', 'facts', g.rows.length ? `${g.points} of ${TOTAL} points · ${g.done} of ${g.rows.length} achievements` : 'Achievements are on their way.'),
    bar(g.points, TOTAL, `${g.list.title} points`), link(at, `Play ${g.list.title}`, 'play'));
  if (g.rows.length) {
    const all = el('details', '', el('summary', '', 'All achievements'), el('ul', 'feats', ...g.rows.map(item)));
    all.open = open.has(id); all.dataset.game = id; body.append(all);
  }
  return el('li', 'card', shot, body);
}

const app = document.querySelector('#app')!, note = document.querySelector('#note')!;
function show(cloud: Cloud['saves']) {
  const games = GAMES.map(list => tally(list, [parse(stored(list.key)), cloud[list.game] ?? null]));
  const { have, of } = score(games), t = title(have);
  const open = new Set([...app.querySelectorAll<HTMLDetailsElement>('details[open]')].map(d => d.dataset.game!));
  const top = el('section', 'total',
    el('p', 'rank', t.name),
    el('p', 'score', el('b', '', num(have)), ` of ${num(of)} points`),
    bar(have - t.from, (t.next?.at ?? have) - t.from || 1, 'Progress to the next title'),
    el('p', 'facts', t.next ? `${num(t.next.need)} more to become ${t.next.name}.` : 'There is no higher title. Have a biscuit.'));
  if (!t.next) (top.querySelector('.bar i') as HTMLElement).style.width = '100%';
  const near = closest(games).map(({ game, row }) => el('li', '',
    el('b', '', row.feat.name), el('small', '', words(row)), bar(row.have, row.need, row.feat.name),
    el('p', 'facts', `${num(row.have)} of ${num(row.need)} · ${row.feat.points} points · `, link(`../${game.list.game}/`, game.list.title))));
  app.replaceChildren(top,
    ...(near.length ? [el('h2', 'head', 'Closest to done'), el('ul', 'near', ...near)] : []),
    el('h2', 'head', 'Across all the games'),
    el('ul', 'ribbons', ...ribbons(games).map(r => el('li', r.got ? 'got' : '',
      el('span', 'mark', r.got ? '🎀' : '○'), el('b', '', r.name), el('small', '', r.how), el('small', 'count', r.got ? 'Earned' : `${r.have} of ${r.need} games`)))),
    el('h2', 'head', 'Game by game'),
    el('ul', 'games', ...games.map(g => card(g, open))));
  try { localStorage.setItem(SCORES, scores(games, stored(SCORES))); } catch { /* fine */ }
}

const TROUBLE = {
  '': 'Includes the progress in your account.',
  out: 'Your sign-in has run out, so this shows what is on this device. Open a game to sign in again.',
  some: 'Some of your account could not be reached just now, so a few games show only what is on this device.',
  all: 'Your account could not be reached just now, so this shows what is on this device.',
};
async function account() {
  const me = parse(stored('saves:me')) as { token?: unknown } | null, service = find(location);
  if (!service || typeof me?.token !== 'string') return;
  note.textContent = 'Looking in your account...';
  const got = await fromAccount(service, me.token, GAMES.map(g => g.game));
  note.textContent = TROUBLE[got.trouble];
  show(got.saves);
}
show({});
void account().catch(() => { note.textContent = TROUBLE.all; });
// Coming Back from a game: read its save again.
addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
