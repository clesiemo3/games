// Screens, taps and time. The rules are in sim.ts, the fight is drawn in draw.ts.
import * as S from './sim.ts';
import { AREA, BOTH_AT, CATS, CAT_IDS, HABIT_AT, ITEMS, ITEM_MAX, LAST, OPENS, STAT, TRICK_AT, WINGS, WING_IDS, BONDS, itemMods, itemOf, places, sewCost } from './data.ts';
import type { HeroId, Mods, Stat, WingId } from './data.ts';
import { BIG_BEST, FOES, FOE_IDS, TRAIT, needs, standing } from './foes.ts';
import { AREAS, STORY, isBoss, placeOf } from './areas.ts';
import type { Moment } from './areas.ts';
import { BRANCHES, NAP_AT, ODDS, TREE, dreamsFor, nodeCost, nodeOf, oddOf } from './dreams.ts';
import { CAP, KEY, after, blank, joined, keep, read, save, seats, since } from './store.ts';
import * as D from './draw.ts';
import { paint, pic, repaint } from './paint.ts';
import { roomPicture } from './art-world.ts';
import { percent, short, span } from './words.ts';
import { hush, play, wake } from './sound.ts';
import { FEATS } from './feats.ts';
import { merge } from './merge.ts';
import { startFeats } from '../../shared/feats.ts';
import { startReports } from '../../shared/reports.ts';
import { startUpdates } from '../../shared/updates.ts';
import { startSaves } from '../../shared/saves.ts';

const app = document.querySelector<HTMLElement>('#app')!, sheet = document.querySelector<HTMLDialogElement>('#sheet')!;
const $ = <T extends HTMLElement = HTMLElement>(q: string) => document.querySelector<T>(q)!;
const old = localStorageHas(); function localStorageHas() { try { return !!localStorage.getItem(KEY); } catch { return false; } }
let g = S.newGame(save); g.watch = true; S.rest(g);
type Tab = 'cats' | 'gear' | 'map' | 'camp' | 'dreams';
let tab: Tab = 'cats', book = false, pets = 0, room = -1, lastBuy: Record<string, number> = {}, armed = '';
const TABS: [Tab, string, string, string][] = [['cats', 'Cats', 'cats', ''], ['gear', 'Things', 'gear', 'gear'], ['map', 'Map', 'map', ''], ['camp', 'Friends', 'camp', 'camp'], ['dreams', 'Dreams', 'dream', 'nap']];
const amount = (what: 'kibble' | 'button' | 'dream', n: number | string) => `<span class="amt">${pic('icon:' + what)}${n}</span>`;
const name = (id: HeroId) => CATS[id].cat, tabOpen = (t: Tab) => { const o = TABS.find(x => x[0] === t)![3]; return !o || S.opened(save, o); };
const has = (id: string) => save.seen.includes(id), mark = (...ids: string[]) => { for (const id of ids) if (!has(id)) save.seen.push(id); };
/** "+45% health, −10% speed". */
const mods = (m: Mods, times = 1) => (Object.entries(m) as [Stat, number][]).map(([k, v]) => (['lure', 'late', 'regen', 'echo', 'alone', 'up', 'ready'].includes(k)
  ? k === 'late' ? `${percent(v)} attack after a 4-second nap` : k === 'regen' ? `${(v * 100).toFixed(1)}% of its health back each second` : k === 'echo' ? `${Math.round(v * 100)}% chance to use an ability twice` : k === 'alone' ? `${percent(v)} attack when alone in its row` : STAT[k]
  : `<span class="${v < 0 ? 'bad' : ''}">${percent(v * times)} ${STAT[k]}</span>`)).join(', ');

// ---- the frame
app.innerHTML = `<div id="left"><header id="top"><div id="purse"></div><button class="round" data-do="sound" aria-label="Sound"></button><button class="round" data-do="menu" aria-label="Menu"></button></header>
  <div id="stage"><div id="room"></div><canvas></canvas><div id="note" role="status"></div></div><div id="where"></div></div><div id="right"><section id="panel"></section><nav id="tabs"></nav></div>`;
const canvas = $<HTMLCanvasElement>('#stage canvas');
function fit() { const r = $('#stage').getBoundingClientRect(); if (r.width > 0) D.resize(canvas, r.width, r.height - D.STRIP); }
let sizing = 0; addEventListener('resize', () => { clearTimeout(sizing); sizing = window.setTimeout(fit, 150); });
canvas.addEventListener('webglcontextrestored', D.forget); canvas.addEventListener('contextrestored', D.forget);

function top() {
  paint($('#purse'), amount('kibble', short(save.run.kibble)) + (S.opened(save, 'sew') ? amount('button', short(save.buttons)) : '') + (save.dreamt ? amount('dream', short(S.dreamsLeft(save))) : ''));
  paint($('#top [data-do=sound]'), pic(save.sound ? 'icon:sound' : 'icon:mute')); $('#top [data-do=sound]').setAttribute('aria-pressed', String(save.sound)); paint($('#top [data-do=menu]'), pic('icon:menu'));
  const r = save.run, at = S.here(save), wing = r.place === 'stairs' ? null : WINGS[r.place], n = S.rooms(save), big = !wing && isBoss(at.floor);
  paint($('#where'), `<div class="at"><b>${wing ? `${wing.name} ${at.floor}` : `Floor ${at.floor}`}</b><small>${at.stuck ? (r.stay ? 'Staying here' : `Practising for ${wing ? 'depth' : 'floor'} ${at.stuck}`) : r.stay ? 'Staying here' : big ? FOES[placeOf(at.floor).boss].name : wing ? 'Going deeper' : placeOf(at.floor).name}</small></div>
    <div class="pips" role="img" aria-label="Room ${at.room + 1} of ${n}">${Array.from({ length: n }, (_, i) => `<i class="${i < at.room ? 'done' : i === at.room ? 'now' : ''}${big ? ' big' : ''}"></i>`).join('')}</div>
    ${at.stuck ? '<button data-do="retry">Try again</button>' : `<button data-do="stay" aria-label="${r.stay ? 'Go on to the next floor' : 'Stay on this floor'}">${r.stay ? 'Go on' : 'Stay'}</button>`}`);
  paint($('#tabs'), TABS.map(([t, label, icon, open]) => { const on = tabOpen(t); return `<button data-tab="${t}" class="${tab === t ? 'on' : ''}${on ? '' : ' shut'}"${tab === t ? ' aria-current="page"' : ''}>${pic(on ? 'icon:' + icon : 'icon:lock')}<span>${on ? label : `Floor ${OPENS.find(o => o.id === open)!.at}`}</span>${on && dot(t) ? '<em aria-label="something new"></em>' : ''}</button>`; }).join(''));
  const art = wing ? 8 + WING_IDS.indexOf(wing.id) : placeOf(at.floor).art;
  if (art !== room) { room = art; $('#room').style.backgroundImage = `url("data:image/svg+xml,${encodeURIComponent(roomPicture(art))}")`; }
}
/** Something on that page can be done now. */
function dot(t: Tab): boolean {
  if (t === tab) return false;
  if (t === 'cats') return g.cats.some(c => !save.picks[c.id]?.[0] && c.level >= TRICK_AT);
  if (t === 'dreams') return TREE.some(n => S.canDream(save, n.id));
  if (t === 'camp') return save.camp.length < seats(save.tree) && S.friends(save).some(f => !save.camp.includes(f));
  if (t === 'gear') return g.cats.some(c => !S.teamOf(save).worn[c.id]?.[0]) && ITEMS.some(i => i.slot === 0 && save.gear[i.id] && !wearer(i.id));
  return false;
}
const wearer = (id: string) => CAT_IDS.find(c => S.teamOf(save).worn[c]?.includes(id));

// ---- pages
const PAGES: Record<Tab, () => string> = {
  cats() {
    const n = save.buy, team = S.teamOf(save), rows = S.opened(save, 'rows'), home = CAT_IDS.filter(c => joined(save.deep, c) && !team.front.includes(c) && !team.back.includes(c)), going = g.cats.map(c => c.id);
    const cat = (id: HeroId) => { const L = S.levelOf(save, id), many = n || Math.max(1, S.canBuy(save, id)), cost = S.priceOf(save, id, many), c = g.cats.find(c => c.id === id), pick = L >= TRICK_AT && !save.picks[id]?.[0] ? 'Pick a trick' : L >= HABIT_AT && !save.picks[id]?.[1] ? 'Pick a habit' : '';
      return `<li><button class="who" data-cat="${id}">${pic('face:' + id)}<span><b>${name(id)}</b><small>${going.includes(id) ? `Level ${L} · ${pick ? `<u>${pick}</u>` : c ? `${short(c.atk / c.rate)} attack` : ''}` : 'Sits this dream out'}</small><i class="grow"><i style="width:${(L % 10) * 10}%"></i></i></span></button><button class="buy" data-train="${id}"${cost > save.run.kibble ? ' disabled' : ''}><span>Train${many > 1 ? ` ×${many}` : ''}</span>${amount('kibble', short(cost))}</button></li>`; };
    const next = nextUp(), bonds = S.opened(save, 'bonds'), on = S.bondsOf(going), size = team.front.length + team.back.length, room = places(save.deep) - size;
    return `<div class="tools">${S.opened(save, 'teams') ? `<div class="seg" role="group" aria-label="Party">${[0, 1, 2].map(i => `<button data-team="${i}" aria-pressed="${save.team === i}" aria-label="Party ${i + 1}">${i ? '' : 'Party '}${i + 1}</button>`).join('')}</div>` : ''}
      <div class="seg" role="group" aria-label="Train how much">${[1, 10, 0].map(b => `<button data-buy="${b}" aria-pressed="${n === b}">${b ? '×' + b : 'Most'}</button>`).join('')}</div>${save.tree.train ? `<button class="small" data-do="auto" aria-pressed="${save.auto}">Train by themselves: ${save.auto ? 'on' : 'off'}</button>` : ''}</div>
      ${save.deep < 3 && !save.naps ? '<p class="next">They walk and fight by themselves. Kibble pays for training. Tap a monster to boop it, or a cat to stroke it.</p>' : ''}${team.front.length ? `<h3>${rows ? 'Front row' : 'Your party'}</h3><ul class="cats">${team.front.map(cat).join('')}</ul>` : ''}${team.back.length ? `${rows || !team.front.length ? '<h3>Back row</h3>' : ''}<ul class="cats">${team.back.map(cat).join('')}</ul>` : ''}
      <p class="fine">Every tenth level is a big step: 25% more of everything.</p>
      ${home.length ? `<h3>At home${room > 0 ? `, room for ${room} more` : ''}</h3><div class="faces">${home.map(c => `<button data-cat="${c}">${pic('face:' + c)}<span>${name(c)}</span></button>`).join('')}</div>` : ''}
      ${bonds ? `<h3>Good company</h3><ul class="bonds">${[...BONDS].filter(b => !b.who || b.who.every(c => joined(save.deep, c))).sort((a, b) => +on.includes(b) - +on.includes(a)).map(b => `<li class="${on.includes(b) ? 'on' : ''}"><b>${b.name}</b><span>${b.text}: ${mods(b.mods)}</span></li>`).join('')}</ul>` : ''}
      ${next ? `<p class="next">${next}</p>` : ''}`;
  },
  gear() {
    const mine = ITEMS.filter(i => save.gear[i.id]), sew = S.opened(save, 'sew'), hidden = ITEMS.filter(i => !save.gear[i.id]);
    const card = (i: typeof ITEMS[number]) => { const L = save.gear[i.id], on = wearer(i.id), cost = sewCost(i, L); return `<li><button class="thing" data-item="${i.id}">${pic('item:' + i.id)}${on ? pic('face:' + on, 'on') : ''}<span><b>${i.name}</b> <em>${L}</em><small>${mods(itemMods(i, L))}</small></span></button>${sew ? `<button class="buy" data-sew="${i.id}"${L >= ITEM_MAX || cost > save.buttons ? ' disabled' : ''}><span>${L >= ITEM_MAX ? 'Finished' : 'Sew'}</span>${L >= ITEM_MAX ? '' : amount('button', short(cost))}</button>` : ''}</li>`; };
    return `${mine.length ? '' : '<p>Nothing yet. Rooms and big monsters sometimes leave a thing to wear.</p>'}${([0, 1] as const).map(s => { const l = mine.filter(i => i.slot === s); return l.length ? `<h3>${s ? 'Trinkets' : 'To wear'}</h3><ul class="things">${l.map(card).join('')}</ul>` : ''; }).join('')}
      <p class="fine">${mine.length} of ${ITEMS.length} found.${hidden.length ? ' A second find mends the first: one level more.' : ''}${sew ? '' : ` From floor ${OPENS.find(o => o.id === 'sew')!.at} you can sew.`}</p>`;
  },
  map() {
    const r = save.run, at = r.spots.stairs, wings = S.opened(save, 'wings'), odd = oddOf(r.odd), areas = AREAS.slice(0, Math.min(8, Math.floor((save.deep - 1) / AREA) + 1));
    return `${odd ? `<p class="next">Odd dream: <b>${odd.name}</b> ${odd.text} ${save.done.includes(odd.id) ? 'Goal reached. The prize is yours.' : `Pass floor ${odd.goal}. This run: ${r.best}.`}</p>` : ''}
      <h3>The stairs</h3><div class="stairs"><button data-go="-1"${at.floor <= 1 && r.place === 'stairs' ? ' disabled' : ''} aria-label="One floor up">−</button><div><b>Floor ${at.floor}</b><small>Deepest this time ${r.best}, ever ${save.deep}</small></div><button data-go="1"${at.floor >= r.best ? ' disabled' : ''} aria-label="One floor down">+</button>${r.place !== 'stairs' ? '<button class="go" data-place="stairs">Go there</button>' : at.floor < r.best ? '<button data-go="99">To the deepest</button>' : ''}</div>
      ${wings ? `<h3>Side doors</h3><ul class="wings">${WING_IDS.map(w => { const W = WINGS[w], here = r.place === w; return `<li class="${here ? 'on' : ''}">${pic('room:' + (8 + WING_IDS.indexOf(w)))}<div><b>${W.name}</b><p>${W.text}</p><small>${W.hint}</small></div><button data-place="${w}"${here ? ' disabled' : ''}>${here ? 'You are here' : 'Go in'}</button></li>`; }).join('')}</ul>` : ''}
      <h3>The way down</h3><ul class="areas">${areas.map((a, i) => { const top = i * AREA + AREA, done = save.deep > top; return `<li>${pic('room:' + i)}<div><b>${a.name}</b><small>Floors ${top - 11} to ${top}. ${done ? `${FOES[a.boss].name} is asleep.` : a.text + '.'}</small></div></li>`; }).reverse().join('')}</ul>
      ${save.ended ? '<p class="fine">Below floor 96 lie the Dreaming Depths. Nobody has found the end of them.</p>' : `<p class="fine">${8 - areas.length ? `${8 - areas.length} more below.` : 'This is the lowest part anybody knows.'}</p>`}`;
  },
  camp() {
    const pals = S.friends(save), n = seats(save.tree);
    if (book) return `<div class="tools"><button class="small" data-do="book">‹ Back to the fire</button></div><h3>The monster book, ${FOE_IDS.filter(id => save.slept[id]).length} of ${FOE_IDS.length}</h3><div class="book">${FOE_IDS.map(id => { const s = standing(id, save.slept[id]); return s ? `<button data-foe="${id}">${pic('foe:' + id)}<b>${FOES[id].name}</b><small>${['', 'Met', 'Friend', 'Best friend'][s]}</small></button>` : `<button class="dark" data-foe="${id}">${pic('foe:' + id)}<b>?</b><small>Floor ${FOES[id].area * AREA + 1} on</small></button>`; }).join('')}</div>`;
    return `<div class="fire">${pic('icon:camp', 'flame')}<div class="seats">${Array.from({ length: n }, (_, i) => save.camp[i] ? `<button data-foe="${save.camp[i]}">${pic('foe:' + save.camp[i])}<b>${FOES[save.camp[i]].friend.name}</b></button>` : '<span class="empty">An empty cushion</span>').join('')}</div></div>
      <div class="tools"><button data-do="book" class="go">${pic('icon:book')} The monster book</button></div>
      ${pals.length ? `<h3>Friends</h3><ul class="things">${pals.sort((a, b) => +save.camp.includes(b) - +save.camp.includes(a)).map(id => { const s = standing(id, save.slept[id]), here = save.camp.includes(id); return `<li><button class="thing" data-foe="${id}">${pic('foe:' + id)}<span><b>${FOES[id].friend.name}</b> ${s > 2 ? '<em>Best friend</em>' : ''}<small>${FOES[id].friend.text}${s > 2 ? ', twice over' : ''}</small></span></button><button class="buy" data-seat="${id}"${!here && save.camp.length >= n ? ' disabled' : ''}>${here ? 'Stand up' : 'Sit down'}</button></li>`; }).join('')}</ul>` : '<p>No friends yet. Forty bedtimes make a friend, and a big monster needs only one.</p>'}`;
  },
  dreams() {
    const worth = S.napWorth(g), can = S.canNap(save), odd = oddOf(save.run.odd), left = S.dreamsLeft(save), openOdd = S.opened(save, 'odd');
    return `<div class="napcard">${pic('nap:lich')}<div><h3>A proper nap</h3><p>${can ? `A nap now brings <b>${worth} ${worth === 1 ? 'Dream' : 'Dreams'}</b>. ${nextWorth(worth)}` : `Reach floor ${NAP_AT} this time round, and a nap brings Dreams.`}</p>
      <p class="fine">Starts again: floors, kibble and levels. Stays: ${amount('dream', 'Dreams')}, things to wear, buttons, friends, tricks and every cat.</p>${can || odd ? `<button class="go" data-do="nap">${can ? 'Go home and nap…' : 'Wake from this odd dream…'}</button>` : ''}</div></div>
      <h3>What Dreams are for <span class="right">${amount('dream', short(left))}</span></h3>
      ${BRANCHES.map((b, i) => { const l = TREE.filter(n => n.branch === i && (!n.after || save.ended)); return `<h4>${b}</h4><ul class="tree">${l.map(n => { const L = save.tree[n.id] ?? 0, cost = nodeCost(n, L), locked = n.needs && (save.tree[n.needs[0]] ?? 0) < n.needs[1], full = L >= n.max; return `<li class="${L ? 'on' : ''}"><div><b>${n.name}</b> <em>${n.max > 1 ? `${L}${n.max < 100 ? ` of ${n.max}` : ''}` : L ? 'Yours' : ''}</em><small>${locked ? `First: ${nodeOf(n.needs![0]).name}, level ${n.needs![1]}` : n.text}</small></div><button class="buy" data-dream="${n.id}"${S.canDream(save, n.id) ? '' : ' disabled'}>${full ? 'All dreamt' : amount('dream', short(cost))}</button></li>`; }).join('')}</ul>`; }).join('')}
      ${openOdd ? `<h3>Odd dreams, ${save.done.length} of ${ODDS.length}</h3><p class="fine">A nap with a strange rule, from floor 1. Pass the goal and the prize is yours for good. You can wake up at any time.</p><ul class="tree">${ODDS.filter(o => !o.after || save.ended).map(o => `<li class="${save.done.includes(o.id) ? 'on' : ''}"><div><b>${o.name}</b><small>${o.text} Pass floor ${o.goal}: ${o.prize}.</small></div>${save.done.includes(o.id) ? `<span class="tick">${pic('icon:check')}</span>` : `<button class="buy" data-odd="${o.id}"${can && save.run.odd !== o.id ? '' : ' disabled'}>${save.run.odd === o.id ? 'Dreaming' : 'Nap'}</button>`}</li>`).join('')}</ul>` : ''}`;
  },
};
const nextWorth = (now: number) => { for (let f = save.run.best + 1; f < save.run.best + 40; f++) { const w = Math.floor(dreamsFor(f) * (1 + g.party.dreams)); if (w >= Math.max(now + 1, Math.ceil(now * 1.25))) return `At floor ${f} it would be ${w}.`; } return ''; };
function nextUp() {
  const o = OPENS.find(o => o.at > save.deep), c = CAT_IDS.map(id => CATS[id]).sort((a, b) => a.from - b.from).find(c => c.from > save.deep);
  return o && (!c || o.at <= c.from) ? `Floor ${o.at}: <b>${o.name}</b>` : c ? `Floor ${c.from}: <b>somebody new</b>` : save.ended ? '' : `Floor ${LAST}: <b>whoever is awake down there</b>`;
}
function panel() { const p = $('#panel'); p.className = tab; paint(p, PAGES[tab]()); }

// ---- windows
let view: (() => string) | null = null, closing: (() => void) | null = null, backing = false;
/** Opens a window that keeps itself up to date. The heading gets the focus, or a browser scrolls down to the first button. */
function show(html: () => string, cls = '', then: (() => void) | null = null) {
  const fresh = !sheet.open; closing = then; view = html; sheet.className = cls; repaint(sheet); sheet.replaceChildren(); paint(sheet, html() + `<button class="x" data-do="shut" aria-label="Close">${pic('icon:close')}</button>`);
  if (fresh) { sheet.showModal(); if (!backing && !history.state?.sheet) history.pushState({ sheet: 1 }, ''); }
  sheet.scrollTop = 0; const h = sheet.querySelector('h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
}
const refreshSheet = () => { if (sheet.open && view) paint(sheet, view() + `<button class="x" data-do="shut" aria-label="Close">${pic('icon:close')}</button>`); };
function shut() { if (!sheet.open) return; const then = closing; closing = view = null; sheet.close(); sheet.replaceChildren(); repaint(sheet); then?.(); if (!sheet.open) { if (history.state?.sheet && !backing) { backing = true; history.back(); } setTimeout(news, 250); } }
// Our own step back arrives a moment later, when the next window may be open already.
addEventListener('popstate', () => { if (backing) { backing = false; if (sheet.open) history.pushState({ sheet: 1 }, ''); } else if (sheet.open) shut(); });
sheet.addEventListener('cancel', e => { e.preventDefault(); shut(); });
sheet.addEventListener('click', e => { if (e.target === sheet) { const r = sheet.getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) shut(); } });

function catSheet(id: HeroId) {
  show(() => {
    const c = CATS[id], L = S.levelOf(save, id), t = S.teamOf(save), place = t.front.includes(id) ? 0 : t.back.includes(id) ? 1 : 2, full = place === 2 && t.front.length + t.back.length >= places(save.deep), x = g.cats.find(c => c.id === id), worn = t.worn[id] ?? ['', ''], last = place < 2 && t.front.length + t.back.length === 1;
    const rowFull = (r: 0 | 1) => place !== r && (r ? t.back : t.front).length >= 3, picks = save.picks[id] ?? [0, 0], both = S.opened(save, 'both') && L >= BOTH_AT;
    const choice = (which: 0 | 1, at: number, title: string, list: { name: string; text: string }[]) => `<h3>${title}</h3>${L < at ? `<p class="fine">From level ${at}.${picks[which] ? ` Then: ${list[picks[which] - 1].name}.` : ''}</p>` : ''}<div class="two">${list.map((k, i) => `<button data-pick="${id}:${which}:${i + 1}" aria-pressed="${picks[which] === i + 1 || (which === 1 && both)}"><b>${k.name}</b><small>${k.text}</small></button>`).join('')}</div>`;
    return `<div class="who2">${pic('cat:' + id)}<div><h2>${c.cat}</h2><p class="fine">${c.job}, level ${L}. ${c.claw ? 'Claws' : 'Magic'}, ${c.far ? 'long' : 'short'} reach.</p><p>${c.short}</p></div></div>
      ${x ? `<p class="stats"><span><b>${short(x.max)}</b> health</span><span><b>${short(x.atk / x.rate)}</b> attack a second</span><span><b>${x.cd.toFixed(1)} s</b> between abilities</span></p>` : ''}
      <div class="seg wide" role="group" aria-label="Place">${['Front row', 'Back row', 'At home'].map((n, i) => `<button data-row="${id}:${i}" aria-pressed="${place === i}"${(i < 2 && (full || rowFull(i as 0 | 1))) || (i === 2 && last) ? ' disabled' : ''}>${n}</button>`).join('')}</div>${full ? '<p class="fine">The party is full. Send somebody home first.</p>' : ''}
      ${S.opened(save, 'gear') && place < 2 ? `<h3>Wears</h3><div class="two">${([0, 1] as const).filter(s => !s || S.opened(save, 'trinkets')).map(s => `<button data-slot="${id}:${s}">${worn[s] ? pic('item:' + worn[s]) : ''}<b>${worn[s] ? itemOf(worn[s])!.name : s ? 'No trinket' : 'Nothing yet'}</b><small>${worn[s] ? mods(itemMods(itemOf(worn[s])!, save.gear[worn[s]])) : 'Choose'}</small></button>`).join('')}</div>` : ''}
      <h3>${c.ability.name}</h3><p>${c.ability.text}</p>${choice(0, TRICK_AT, 'Trick: pick one', c.tricks)}${choice(1, HABIT_AT, both ? 'Habits: both, by now' : 'Habit: pick one', c.habits)}<p class="fine">Change your mind whenever you like. It costs nothing.</p>`;
  });
}
const slotSheet = (id: HeroId, slot: 0 | 1) => show(() => { const now = S.teamOf(save).worn[id]?.[slot] ?? '', list = ITEMS.filter(i => i.slot === slot && save.gear[i.id]); return `<h2>For ${name(id)}</h2>${list.length ? '' : '<p>The box is empty. Rooms and big monsters sometimes leave a thing to wear.</p>'}<ul class="things">${list.map(i => { const on = wearer(i.id); return `<li><button class="thing${i.id === now ? ' on' : ''}" data-wear="${id}:${slot}:${i.id}">${pic('item:' + i.id)}${on ? pic('face:' + on, 'on') : ''}<span><b>${i.name}</b> <em>${save.gear[i.id]}</em><small>${mods(itemMods(i, save.gear[i.id]))}</small></span></button></li>`; }).join('')}</ul>${now ? `<button data-wear="${id}:${slot}:">Take it off</button>` : ''}`; });
const itemSheet = (id: string) => show(() => { const i = itemOf(id)!, L = save.gear[id], on = wearer(id), team = g.cats.map(c => c.id); return `<div class="who2">${pic('item:' + id)}<div><h2>${i.name}</h2><p class="fine">Level ${L} of ${ITEM_MAX}</p><p>${i.text}</p></div></div><p>${mods(itemMods(i, L))}</p>${L < ITEM_MAX ? `<p class="fine">Next level: ${mods(itemMods(i, L + 1))}</p>` : ''}<h3>Who wears it?</h3><div class="faces">${team.map(c => `<button data-wear="${c}:${i.slot}:${on === c ? '' : id}" aria-pressed="${on === c}">${pic('face:' + c)}<span>${name(c)}</span></button>`).join('')}</div>`; });
const foeSheet = (id: string) => show(() => { const f = FOES[id], n = save.slept[id] ?? 0, s = standing(id, n), [a, b] = needs(id); if (!s) return `<div class="who2 dark">${pic('foe:' + id)}<div><h2>Somebody</h2><p>Lives from floor ${f.area * AREA + 1} on, or behind a side door. You have not met.</p></div></div>`;
  return `<div class="who2">${pic((s > 2 ? 'nap:' : 'foe:') + id)}<div><h2>${f.name}</h2><p class="fine">Put to bed ${short(n)} ${n === 1 ? 'time' : 'times'}</p><p>${f.lines[0]}</p></div></div>${n >= (f.big ? 1 : 10) ? `<p>${f.lines[1]}</p>` : '<p class="fine">Ten bedtimes for the next page.</p>'}
    ${f.traits.length ? `<ul class="traits">${f.traits.map(t => `<li><b>${TRAIT[t].name}:</b> ${TRAIT[t].text}</li>`).join('')}</ul>` : ''}${f.big ? `<p><b>${f.big.name}:</b> ${f.big.text}.</p>` : ''}
    <h3>${s > 1 ? `${f.friend.name}, your ${s > 2 ? 'best friend' : 'friend'}` : 'Not a friend yet'}</h3><p>${s > 1 ? `By the fire: ${f.friend.text}${s > 2 ? ', twice over' : ''}.` : `${a - n} more bedtimes.`}</p>${s === 2 ? `<p class="fine">Best friends after ${b === BIG_BEST ? b : short(b)} bedtimes, and then twice the help.</p>` : ''}
    ${s > 1 && S.opened(save, 'camp') ? `<button class="go" data-seat="${id}"${!save.camp.includes(id) && save.camp.length >= seats(save.tree) ? ' disabled' : ''}>${save.camp.includes(id) ? 'Leave the fire' : save.camp.length >= seats(save.tree) ? 'The fire is full' : 'Sit by the fire'}</button>` : ''}`; });
const talk = (m: Moment) => `<div class="talk">${m.lines.map(([who, says]) => { const cat = CATS[who as HeroId]; return `<div class="${cat ? 'us' : 'them'}">${pic((cat ? 'face:' : 'foe:') + who)}<p><b>${cat ? cat.cat : FOES[who].big ? FOES[who].name : FOES[who].name}</b>${says}</p></div>`; }).join('')}</div>`;
const story = (m: Moment, first = false) => show(() => `<h2>${first ? 'Catnaps &amp; Catacombs' : m.title}</h2>${talk(m)}${m.id === '7a' ? '<p class="lead">You have put the whole of the catacombs to bed. Everybody sleeps at night now, and the treats came home. There is a stair behind the pillow, if you are not sleepy yet.</p>' : ''}<button class="go" data-do="shut">${first ? 'Down we go' : m.id === '7a' ? 'Good night' : 'Go on'}</button>`, 'story');
const past = () => STORY.filter(m => has(m.id));
const storySheet = () => show(() => `<h2>The story so far</h2>${past().map((m, i, l) => `${l[i - 1]?.title === m.title ? '' : `<h3>${m.title}</h3>`}${talk(m)}`).join('')}`, 'story');
function menu() {
  show(() => `<h2>Your progress</h2><p class="stats"><span><b>${save.deep}</b> deepest floor</span><span><b>${S.friends(save).length}</b> friends</span><span><b>${save.naps}</b> naps</span><span><b>${short(save.stats.rooms)}</b> rooms</span></p>
    <div class="stack"><button data-do="story">The story so far</button><button data-do="how">How it works</button><a class="all" href="https://clesiemo3.com/games/"><span aria-hidden="true">‹</span> All games</a></div>
    <div id="feats" data-keep></div><div id="saves" data-keep></div><div id="reports" data-keep></div><div id="updates" data-keep></div><button class="link" data-do="again">${armed === 'again' ? 'Really start again? Everything but achievements goes. Tap once more.' : 'Start again from nothing'}</button>`);
  feats.panel($('#feats')); if (!saves.panel($('#saves'))) $('#saves').innerHTML = '<p class="fine">Your progress is saved on this device.</p>'; reports.panel($('#reports')); updates.panel($('#updates'));
}
const how = () => show(() => `<h2>How it works</h2><ul class="plain"><li>The party walks and fights by itself. Tapping a monster is a small boop: nice, never needed.</li><li>Spend kibble on training. Every tenth level is a big step.</li><li>If a floor is too much, the party naps, goes one floor up and practises. It tries again after twenty rooms, or when you ask.</li><li>Close the game and they carry on, for up to ${CAP / 3600} hours, at ${Math.round(S.awayRate(save) * 100)}% of the usual pace.</li><li>Stuck? Look at who suits the monsters here, what everybody wears and who gets on. Later there are friends, side doors and proper naps.</li><li>A toy mouse runs past now and then. Catch it for some kibble.</li></ul><button class="go" data-do="shut">Good</button>`);
function napSheet(odd: string | null) {
  const o = oddOf(odd), can = S.canNap(save), worth = can ? S.napWorth(g) : 0;
  show(() => `<h2>${o ? o.name : can ? 'A proper nap' : 'Wake up?'}</h2>${o ? `<p class="lead">${o.text}</p><p>Pass floor ${o.goal} before your next nap to keep ${o.prize.toLowerCase()} for good.</p>` : ''}<p>${worth ? `The party goes home and wakes with <b>${worth} ${worth === 1 ? 'Dream' : 'Dreams'}</b>.` : 'The party wakes up at the top of the stairs. No Dreams this time: you are above floor 24.'}</p>
    <div class="two flat"><div><b>Starts again</b><small>Floor ${o ? 1 : S.startFloor(save)}. Kibble and levels.</small></div><div><b>Stays</b><small>Dreams, things to wear, buttons, friends, tricks, all your cats.</small></div></div><div class="row"><button data-do="shut">Not yet</button><button class="go" data-nap="${odd ?? ''}">Good night</button></div>`, 'night');
}
type Card = { art: string; title: string; text: string };
const cards = (title: string, list: Card[], more = '') => show(() => `<h2>${title}</h2>${list.map(c => `<div class="card">${pic(c.art)}<div><b>${c.title}</b><p>${c.text}</p></div></div>`).join('')}${more}<button class="go" data-do="shut">${list.length ? 'Lovely' : 'Good'}</button>`);
/** Story moments, new cats and new things to do, one window at a time and never over another. */
function news() {
  if (sheet.open || document.querySelector('dialog[open]')) return;
  const due = STORY.filter(m => !has(m.id) && (m.when === 'enter' ? save.deep >= m.at : save.deep > m.at));
  if (due.length) { const m = due.length > 2 ? due.at(-2)! : due[0]; mark(...due.slice(0, due.indexOf(m) + 1).map(m => m.id)); keep(); return story(m, m.id === '0e'); } // after a long sleep, only the last two; the rest is in the menu
  const list: Card[] = [];
  for (const id of CAT_IDS) if (CATS[id].from > 1 && joined(save.deep, id) && !has(id)) { mark(id); const t = S.teamOf(save), room = t.front.length + t.back.length < places(save.deep); if (room) S.swap(g, id, CATS[id].far || t.front.length >= 3 ? (t.back.length < 3 ? 1 : 0) : 0); list.push({ art: 'cat:' + id, title: `${name(id)} joins you`, text: `${CATS[id].joins} ${CATS[id].short}${room ? '' : ' Your party is full, so this one waits at home. Tap a face to swap.'}` }); }
  for (const o of OPENS) if (save.deep >= o.at && !has(o.id)) { mark(o.id); list.push({ art: 'icon:' + ({ rows: 'cats', gear: 'gear', camp: 'camp', bonds: 'heart', sew: 'button', nap: 'dream', wings: 'map', trinkets: 'gear', teams: 'cats', odd: 'dream', both: 'star' }[o.id] ?? 'star'), title: o.name, text: o.text }); }
  if (list.length) { keep(); play('friend'); cards(list.length > 1 ? 'What is new' : list[0].title.includes('joins') ? 'Somebody new' : 'Something new', list.slice(0, 5)); }
}
let toastTimer = 0;
function toast(html: string) { const n = $('#note'); repaint(n); paint(n, `<span>${html}</span>`); n.classList.add('on'); clearTimeout(toastTimer); toastTimer = window.setTimeout(() => n.classList.remove('on'), 3400); }

// ---- time
let acc = 0, drawnAt = 0, slow = 0, keptAt = 0, toldAt = 0, mouseIn = 25, talkIn = 14, frame = 0;
/** Everything that passes since the clock was last looked at, however long that is. */
function catchUp() {
  const sec = since(save, Date.now());
  if (sec <= 60) { acc += sec; while (acc >= S.DT) { acc -= S.DT; S.step(g); } return; }
  g.events.length = 0; const r = S.away(g, sec * S.awayRate(save)); acc = 0; g.events.length = 0; keep(); deeds();
  if (sec >= 180) welcome(sec, r);
}
function welcome(sec: number, r: S.Report) {
  const rate = S.awayRate(save), next = () => news(); if (sheet.open) return;
  show(() => `<h2>While you napped</h2><div class="sleepers">${g.cats.map(c => pic('face:' + c.id)).join('')}</div><p class="lead">You were away for ${span(sec)}${sec >= CAP ? ', which is as long as they manage on their own' : ''}. They were busy.</p>
    <ul class="haul"><li>${amount('kibble', '+' + short(r.kibble))}</li>${r.buttons > 0.5 && S.opened(save, 'sew') ? `<li>${amount('button', '+' + short(r.buttons))}</li>` : ''}<li><b>${short(r.rooms)}</b> rooms put to bed</li>${r.floors ? `<li><b>${r.floors}</b> ${r.floors > 1 ? 'floors' : 'floor'} further down</li>` : ''}${r.levels > 0 ? `<li><b>${r.levels}</b> levels trained</li>` : ''}</ul>
    ${r.finds.length ? `<h3>Found, or mended with a second one</h3><div class="faces">${r.finds.map(i => `<span>${pic('item:' + i)}<small>${itemOf(i)!.name}</small></span>`).join('')}</div>` : ''}${r.friends.length ? `<h3>New friends</h3><div class="faces">${r.friends.map(i => `<span>${pic('foe:' + i)}<small>${FOES[i].friend.name}</small></span>`).join('')}</div>` : ''}
    <button class="go" data-do="shut">Good cats</button><p class="fine">Away counts for ${Math.round(rate * 100)}%${rate < 1 ? '. Dreams can make it more' : ''}.</p>`, '', next);
}
const deeds = () => { while (g.deeds.length) feats.earn(g.deeds.pop()!); };
function events(now: number) {
  for (const e of g.events) {
    D.react(g, e, now);
    switch (e.k) {
      case 'hit': case 'cast': case 'gone': case 'down': case 'floor': case 'lost': case 'big': play(e.k); break;
      case 'find': toast(`${pic('item:' + e.id)} ${itemOf(e.id)!.name}${e.level > 1 ? `, now level ${e.level}` : '. New!'}`); play('find'); break;
      case 'friend': toast(`${pic('foe:' + e.id)} ${FOES[e.id].friend.name} is your ${standing(e.id, save.slept[e.id]) > 2 ? 'best friend' : 'friend'} now`); play('friend'); break;
    }
    if (e.k === 'lost') { toast(S.here(save).stuck > 1 ? 'Too much for today. A nap, one floor up, and then again.' : 'A nap, and then again. Some training would help.'); reports.note(`lost at ${S.here(save).stuck}, power ${short(g.power)}`); }
    if (e.k === 'floor') { reports.note(`${save.run.place} ${S.here(save).floor}`); if (!sheet.open) news(); }
  }
  g.events.length = 0; if (g.deeds.length) deeds();
}
function loop(ms: number) {
  frame = requestAnimationFrame(loop); if (ms - drawnAt < 40) return; const dt = Math.min(0.1, (ms - drawnAt) / 1000); drawnAt = ms; const now = ms / 1000;
  catchUp(); events(now); D.draw(g, now, dt);
  mouseIn -= dt; if (mouseIn < 0) { mouseIn = (save.tree.mouse ? 45 : 90) * (0.8 + Math.random() * 0.4); D.runMouse(); }
  talkIn -= dt; if (talkIn < 0 && g.phase === 'fight') { talkIn = 28 + Math.random() * 30; const c = g.cats[Math.floor(Math.random() * g.cats.length)]; if (!c.down) { const l = CATS[c.id].lines; D.say(c.id, l[Math.floor(Math.random() * l.length)]); } }
  if (ms - slow > 330) { slow = ms; top(); panel(); refreshSheet(); }
  if (ms - keptAt > 15000) { keptAt = ms; keep(); }
}
function start() { cancelAnimationFrame(frame); drawnAt = performance.now(); keptAt = drawnAt; frame = requestAnimationFrame(loop); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(frame); since2(); keep(); hush(); } else { catchUp(); start(); wake(); top(); panel(); if (!sheet.open) news(); } });
/** Before hiding: counts the last moment, so nothing falls between watching and being away. */
function since2() { const s = since(save, Date.now()); for (let t = acc + Math.min(s, 60); t >= S.DT; t -= S.DT) S.step(g); acc = 0; g.events.length = 0; deeds(); }
addEventListener('pagehide', () => { if (!document.hidden) { since2(); keep(); } });

// ---- taps
let boops: number[] = [];
canvas.addEventListener('pointerdown', e => {
  wake(); const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  if (D.catchMouse(x, y)) { save.stats.mice++; const got = Math.max(3, g.s.run.time ? S.kibbleAt(S.here(save).floor) * 14 * (1 + g.party.kibble) : 3); S.feed(g, got); play('mouse'); toast(`${pic('icon:kibble')} +${short(got)} from the mouse`); return keep(); }
  const u = D.under(g, x, y), now = performance.now();
  if (u.foe !== undefined) { boops = boops.filter(t => now - t < 1000); if (boops.length < 4 && S.boop(g, u.foe)) { boops.push(now); D.boopAt(x, y); play('boop'); } }
  else if (u.face) catSheet(u.face); else if (u.cat) { D.pet(g, u.cat); play('purr'); if (++pets === 20) feats.earn('purr'); }
});
document.addEventListener('contextmenu', e => { if ((e.target as Element).closest?.('#stage')) e.preventDefault(); });
const quick = (key: string, ms = 90) => { const now = performance.now(); if (now - (lastBuy[key] ?? -1e9) < ms) return true; lastBuy = { [key]: now }; return false; };
function did(ok: boolean, sound = 'tap') { play(ok ? sound : 'no'); if (ok) keep(); top(); panel(); refreshSheet(); }
document.addEventListener('click', e => {
  const b = (e.target as Element).closest<HTMLElement>('button'); if (!b || b.closest('.saves,.report,.feats,.saves-ask')) return; wake(); const d = b.dataset; if (d.do !== 'again') armed = '';
  if (d.tab) { const t = d.tab as Tab; if (!tabOpen(t)) { const o = OPENS.find(o => o.id === TABS.find(x => x[0] === t)![3])!; toast(`${o.name}: from floor ${o.at}`); return; } if (tab === t) book = false; tab = t; $('#panel').scrollTop = 0; play('tap'); top(); panel(); return; }
  if (d.train) { if (quick('t' + d.train)) return; const id = d.train as HeroId; return did(S.train(g, id, save.buy || Math.max(1, S.canBuy(save, id))), 'train'); }
  if (d.cat) return play('tap'), catSheet(d.cat as HeroId);
  if (d.item) return play('tap'), itemSheet(d.item); if (d.foe) return play('tap'), foeSheet(d.foe);
  if (d.sew) { if (quick('s' + d.sew)) return; return did(S.sew(g, d.sew), 'train'); }
  if (d.buy) { save.buy = Number(d.buy); return did(true); }
  if (d.team) { save.team = Number(d.team); S.rest(g); return did(true); }
  if (d.row) { const [id, r] = d.row.split(':'); return did(S.swap(g, id as HeroId, r === '2' ? null : Number(r) as 0 | 1)); }
  if (d.pick) { const [id, w, n] = d.pick.split(':'); S.pickTrick(g, id as HeroId, Number(w) as 0 | 1, Number(n)); return did(true, 'train'); }
  if (d.slot) { const [id, s] = d.slot.split(':'); return slotSheet(id as HeroId, Number(s) as 0 | 1); }
  if (d.wear !== undefined) { const [id, s, i] = d.wear.split(':'); S.wear(g, id as HeroId, Number(s) as 0 | 1, i); did(true); if (b.closest('.things') || !i) catSheet(id as HeroId); return; }
  if (d.seat) return did(S.seat(g, d.seat)); if (d.dream) { if (quick('d' + d.dream)) return; return did(S.dream(g, d.dream), 'dream'); }
  if (d.odd) return napSheet(d.odd);
  if (d.nap !== undefined) { if (quick('nap', 1500)) return; const got = S.nap(g, d.nap || null); tab = got ? 'dreams' : 'cats'; reports.note(`nap, ${got} Dreams`); keep(); play('nap'); closing = () => cards('Good morning', [{ art: 'icon:dream', title: `${got} ${got === 1 ? 'Dream' : 'Dreams'}`, text: got ? 'Everybody slept beautifully. Spend them on the Dreams page before you go down again, or while you walk.' : 'Everybody is awake again, and nothing you own is lost.' }]); shut(); return top(), panel(); }
  if (d.place) { S.go(g, d.place as WingId | 'stairs'); reports.note(`to ${d.place}`); return did(true); }
  if (d.go) { const n = Number(d.go); if (n === 99) S.goTo(g, save.run.best); else { const stairs = save.run.spots.stairs; S.goTo(g, stairs.floor + n); save.run.stay = stairs.floor < save.run.best; } return did(true); }
  switch (d.do) {
    case 'shut': play('tap'); return shut(); case 'menu': play('tap'); return menu(); case 'story': return storySheet(); case 'how': return how(); case 'nap': return napSheet(null);
    case 'sound': save.sound = !save.sound; if (save.sound) { wake(); setTimeout(() => play('friend'), 120); } else hush(); keep(); return top();
    case 'stay': S.go(g, save.run.place, !save.run.stay); return did(true); case 'retry': S.retry(g); return did(true); case 'auto': save.auto = !save.auto; return did(true); case 'book': book = !book; $('#panel').scrollTop = 0; return did(true);
    case 'again': if (armed !== 'again') { armed = 'again'; return refreshSheet(); } armed = ''; Object.assign(save, { ...blank(Date.now() % 1e9), feats: save.feats, sound: save.sound, at: Date.now() }); return renew(), shut();
  }
});
addEventListener('keydown', e => { if (e.key === 'Escape' && !sheet.open && book) { book = false; panel(); } });
function renew() { g = S.newGame(save); g.watch = true; S.rest(g); tab = 'cats'; book = false; room = -1; keep(); top(); panel(); }

// ---- shared parts
const updates = startUpdates(import.meta.env.VITE_BUILD);
const take = (text: string | null) => { Object.assign(save, read(text)); g = S.newGame(save); g.watch = true; S.rest(g); keep(); top(); if (!tabOpen(tab)) tab = 'cats'; panel(); };
const reports = startReports({ game: 'catnaps-and-catacombs', version: import.meta.env.VITE_BUILD, read: () => JSON.stringify(save), apply: take });
const saves = startSaves({ game: 'catnaps-and-catacombs', merge, own: ['sound', 'buy'], started: s => (s.deep ?? 1) > 2, read: () => { if (!document.hidden) catchUp(); return JSON.stringify(save); }, busy: () => sheet.open && !$('#saves'), apply: take });
const feats = startFeats(FEATS, () => save, keep);
// The game saves every few seconds. The sign-in service hears of it every two minutes, and whenever the page is hidden.
after.keep = () => { feats.check(); if (Date.now() - toldAt > 120_000) { toldAt = Date.now(); saves.changed(); } };

fit(); if (!old) save.at = Date.now(); top(); panel(); feats.check(); if (!document.hidden) { catchUp(); start(); } news();
void document.fonts?.ready.then(fit);
if (import.meta.env.DEV) (window as unknown as { qa: unknown }).qa = {
  save, S, D, game: () => g, news, menu, catSheet, foeSheet, itemSheet, tab: (t: Tab, b = false) => { tab = t; book = b; shut(); panel(); top(); },
  /** Somebody who has got this far, with everything that goes with it. */
  at: (floor: number, level = Math.round(floor * 1.7), quiet = true) => { shut(); save.deep = save.run.best = floor; save.ended = floor > LAST; save.run.spots.stairs = { floor, room: 0, stuck: 0, held: 0 }; save.run.place = 'stairs';
    for (const id of CAT_IDS) save.run.levels[id] = level; for (const i of ITEMS) if (i.from <= (floor - 1) / AREA) save.gear[i.id] = 1 + Math.floor(floor / 12); for (const id of FOE_IDS) if (FOES[id].area < (floor - 1) / AREA) save.slept[id] = FOES[id].big ? 2 : 60 + floor * 4;
    const t = S.teamOf(save), order: HeroId[] = ['fighter', 'barbarian', 'cleric', 'wizard', 'ranger', 'rogue'], ids = order.filter(c => joined(floor, c)).slice(0, places(floor)); t.front = ids.filter(c => !CATS[c].far); t.back = ids.filter(c => CATS[c].far); t.worn = {}; save.buttons = floor * 30; save.run.kibble = S.kibbleAt(floor) * 4000; save.dreamt = floor > 24 ? floor * 6 : 0;
    if (quiet) save.seen = [...STORY.filter(m => m.at < floor).map(m => m.id), ...STORY.filter(m => m.when === 'enter' && m.at <= floor).map(m => m.id), ...OPENS.map(o => o.id), ...CAT_IDS]; S.rest(g); top(); panel(); if (!quiet) news(); },
  skip: (sec: number) => { g.watch = false; for (let i = 0; i < sec * 10; i++) S.step(g); g.watch = true; g.events.length = 0; }, away: (h: number) => { save.at -= h * 3600e3; },
  foes: (...ids: string[]) => { g.foes = ids.map((id, i) => ({ ...S.makeFoe(g, id, S.here(save).floor), at: i })); g.phase = 'walk'; g.t = 0; }, mouse: () => D.runMouse(), say: (c: HeroId, t: string) => D.say(c, t),
};
