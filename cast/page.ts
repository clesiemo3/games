import { draw, own } from './draw.ts';
import { DOG_PATTERNS, PATTERNS, type Coat } from './coats.ts';
import { ideas, request, type Character, type Place } from './score.ts';
import { guide } from './guide.ts';
import data from './places.json';

const PLACES = data.places as Place[], GAMES = data.games, KINDS = ['cat', 'dog', 'person', 'toy', 'monster', 'thing'];
const TRAITS = ['sleepy', 'playful', 'sneaky', 'brave', 'calm', 'loud', 'hungry', 'fluffy', 'clever', 'cosy', 'bossy', 'tiny', 'big'];
const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const esc = (s: string) => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const gameName = (id: string) => GAMES.find(g => g.id === id)?.name ?? id;
const LOCK = '<svg viewBox="0 0 40 40" width="18" height="18" aria-label="Private"><path d="M12 18V13Q12 5 20 5Q28 5 28 13V18" stroke="currentColor" stroke-width="4" fill="none"/><rect x="8" y="17" width="24" height="18" rx="4" fill="currentColor"/></svg>';
let cast: Character[] = [];

async function api(url: string, body?: unknown) {
  const res = await fetch(url, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : undefined);
  const out = await res.json(); if (!res.ok) throw new Error(out.error ?? res.statusText); return out;
}

/* The cast */
const main = async (c: Character) => c.coat ? own(c.kind, c.coat) : (c.appears.find(a => a.art) ? draw(c.appears.find(a => a.art)!.art) : Promise.resolve(''));
async function cards() {
  const kind = $<HTMLSelectElement>('#kind').value, game = $<HTMLSelectElement>('#game').value;
  const shown = cast.filter(c => (!kind || c.kind === kind) && (!game || c.appears.some(a => a.game === game)));
  $('#count').textContent = `${shown.length} of ${cast.length}`;
  $('#cards').innerHTML = shown.map(c => `<li class="who" data-id="${esc(c.id)}">
    <div class="big"><span>No drawing yet</span></div>
    <h3>${c.private ? LOCK : ''} ${esc(c.name)}</h3>
    <div class="tags"><span>${c.kind}</span><span>${c.real ? 'real' : 'made up'}</span>${c.pronoun ? `<span>${esc(c.pronoun)}</span>` : ''}${c.traits.map(t => `<span>${t}</span>`).join('')}</div>
    <p>${esc(c.personality)}</p><p class="looks">${esc(c.looks)}${c.notes ? ` <br>Notes: ${esc(c.notes)}` : ''}</p>
    ${c.rules.length ? `<ul class="rules">${c.rules.map(r => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}
    <ul class="seen">${c.appears.map(a => `<li><i></i><span><b>${esc(gameName(a.game))}</b>: ${esc(a.role)}</span></li>`).join('') || '<li><span>Not in a game yet.</span></li>'}</ul>
    ${c.next.length ? `<p class="looks">Ideas: ${c.next.map(esc).join('; ')}</p>` : ''}
    <div class="acts"><button class="go" data-do="where">Where could they go?</button>${c.added ? '<button data-do="remove">Remove</button>' : ''}</div></li>`).join('');
  for (const c of shown) {
    const li = document.querySelector(`.who[data-id="${CSS.escape(c.id)}"]`);
    if (!li) continue;
    const big = await main(c); if (big) li.querySelector('.big')!.innerHTML = big;
    const slots = li.querySelectorAll('.seen i');
    for (const [i, a] of c.appears.entries()) if (a.art && slots[i]) slots[i].innerHTML = await draw(a.art);
  }
}

/* Where could they go */
function where(c: Character) {
  const list = ideas(c, PLACES), d = $<HTMLDialogElement>('#where');
  d.innerHTML = `<h2 tabindex="-1">Where could ${esc(c.name)} go?</h2>
    ${c.private ? `<p class="warn">${LOCK} Private. Every game here is public, so putting ${esc(c.name)} in one makes them public too.</p>` : ''}
    ${list.map((x, i) => `<div class="idea"><h3>${i + 1}. ${esc(gameName(x.place.game))}: ${esc(x.place.name)}</h3>
      <p>${esc(x.why.join(', '))}.</p><p><b>Work:</b> ${esc(x.place.work)}</p><p><b>Limits:</b> ${esc(x.place.limits)}</p><p><code>${esc(x.place.file)}</code></p>
      <button data-copy="${i}">Copy request for Claude</button></div>`).join('') || '<p>No opening takes this kind yet. Add one to cast/places.json.</p>'}
    <form method="dialog"><button>Close</button></form>`;
  d.onclick = async e => {
    const b = (e.target as Element).closest<HTMLButtonElement>('[data-copy]'); if (!b) return;
    const x = list[+b.dataset.copy!], words = request(c, x.place, gameName(x.place.game));
    b.parentElement!.querySelector('textarea')?.remove();
    const area = document.createElement('textarea'); area.rows = 8; area.readOnly = true; area.value = words; b.after(area);
    try { await navigator.clipboard.writeText(words); b.textContent = 'Copied'; } catch { area.select(); b.textContent = 'Select and copy below'; }
  };
  d.showModal(); d.querySelector<HTMLElement>('h2')!.focus(); d.scrollTop = 0;
}

/* The form */
const form = $<HTMLFormElement>('#form'), field = <T extends HTMLElement = HTMLInputElement>(n: string) => form.elements.namedItem(n) as unknown as T;
const chosen: Partial<Coat> = {};
function coatFields() {
  const kind = field<HTMLSelectElement>('kind').value, box = $('#coatbox'), furry = kind === 'cat' || kind === 'dog';
  box.hidden = !furry;
  for (const k of Object.keys(chosen)) delete chosen[k as keyof Coat];
  if (furry) field<HTMLSelectElement>('base').innerHTML = (kind === 'cat' ? PATTERNS : DOG_PATTERNS).map((p, i) => `<option value="${i}">${p.label}</option>`).join('');
  colourFields();
}
function colourFields() {
  const kind = field<HTMLSelectElement>('kind').value, base = +field<HTMLSelectElement>('base').value || 0;
  const p: any = (kind === 'dog' ? DOG_PATTERNS : PATTERNS)[base] ?? PATTERNS[0];
  const keys: [keyof Coat, string, string | undefined][] = kind === 'dog' ? [['fur', 'Fur', p.fur], ['collar', 'Collar', p.collar]]
    : [['fur', 'Fur', p.fur], ['marks', 'Markings', p.marks?.[0]], ['white', 'Pale patches', p.white], ['eye', 'Eyes', p.eye]];
  for (const k of Object.keys(chosen)) delete chosen[k as keyof Coat];
  $('#colours').innerHTML = keys.filter(k => k[2]).map(([k, label, c]) => `<label><input type="color" data-k="${k}" value="${c}"> ${label}</label>`).join('');
  void preview();
}
const coatNow = (): Coat => ({ base: +field<HTMLSelectElement>('base').value || 0, ...chosen });
let turn = 0;
async function preview() {
  const kind = field<HTMLSelectElement>('kind').value, out = $('#preview'), mine = ++turn;
  if (kind !== 'cat' && kind !== 'dog') { out.innerHTML = '<p>Live drawing is for cats and dogs. Others are drawn when they join a game: describe the looks well.</p>'; return; }
  const [a, b] = await Promise.all([own(kind, coatNow(), 'awake'), own(kind, coatNow(), 'asleep')]);
  if (mine === turn) out.innerHTML = `${a}<p>Awake</p>${b}<p>Asleep</p><small>Drawn by Catnap Quilt's own art, in new colours.</small>`;
}
function setUp() {
  const options = (kind: string) => `<option value="${kind}">${kind}</option>`;
  $('#kind').insertAdjacentHTML('beforeend', KINDS.map(options).join(''));
  $('#game').insertAdjacentHTML('beforeend', GAMES.map(g => `<option value="${g.id}">${esc(g.name)}</option>`).join(''));
  field('kind').innerHTML = KINDS.map(options).join('');
  $('#traits').insertAdjacentHTML('beforeend', TRAITS.map(t => `<label><input type="checkbox" name="trait" value="${t}"> ${t}</label>`).join(''));
  $('#kind').onchange = $('#game').onchange = () => void cards();
  field('kind').addEventListener('change', coatFields);
  field('base').addEventListener('change', colourFields);
  $('#colours').addEventListener('input', e => { const i = e.target as HTMLInputElement; chosen[i.dataset.k as 'fur'] = i.value; void preview(); });
  form.onsubmit = async e => {
    e.preventDefault();
    const data = new FormData(form), kind = String(data.get('kind')), button = form.querySelector<HTMLButtonElement>('.go')!;
    button.disabled = true;
    try {
      const { character } = await api('/api/characters', {
        name: data.get('name'), kind, real: data.get('real') === 'yes', pronoun: data.get('pronoun'), private: data.has('hidden'), personality: data.get('personality'), looks: data.get('looks'),
        notes: data.get('notes'), traits: data.getAll('trait'), ...((kind === 'cat' || kind === 'dog') && { coat: coatNow() }),
      });
      cast = (await api('/api/characters')).characters; form.reset(); coatFields(); void cards();
      $('#said').textContent = `${character.name} is in the ${character.private ? 'private' : 'public'} list.`;
      where(cast.find(c => c.id === character.id)!);
    } catch (err) { $('#said').textContent = (err as Error).message; }
    button.disabled = false;
  };
  $('#cards').onclick = async e => {
    const b = (e.target as Element).closest<HTMLButtonElement>('[data-do]'); if (!b) return;
    const c = cast.find(x => x.id === b.closest<HTMLElement>('.who')!.dataset.id)!;
    if (b.dataset.do === 'where') return where(c);
    if (b.textContent !== 'Tap again to remove') { b.textContent = 'Tap again to remove'; return; }
    await api('/api/remove', { id: c.id }); cast = (await api('/api/characters')).characters; void cards();
  };
  coatFields();
}
let guided = false;
function show() {
  const tab = ['style', 'add'].find(t => location.hash === `#${t}`) ?? 'cast';
  document.querySelectorAll('main > section').forEach(s => { (s as HTMLElement).hidden = s.id !== tab; });
  document.querySelectorAll('nav a').forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === `#${tab}`));
  if (tab === 'style' && !guided) { guided = true; void guide($('#style')); }
  scrollTo(0, 0);
}
addEventListener('hashchange', show);
setUp(); show();
cast = (await api('/api/characters')).characters; void cards();
