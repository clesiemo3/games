// Drawings as SVG text: stretched-out cats and dogs seen from above, couches, rooms. One square is 60 wide. The faces come from the other games.
import { ICON, INK, catFace, catLying, dogFace, line } from '../../good-fetch/src/art.ts';
import type { CatId } from '../../good-fetch/src/sim.ts';
import { STEP, body, dogBody, gapAt, lane, type Cat, type Dog, type Level, type Spot, type Way } from './logic.ts';
import type { New, Room } from './words.ts';
export { ICON, INK, catFace, dogFace };
export const S = 60;
type Who = { id: CatId; name: string; pet: 'he' | 'she'; fur: string; tail: string; mark: string; marks: string; edge?: boolean };
export const WHO: Who[] = [
  { id: 'midna', name: 'Midna', pet: 'she', fur: '#a88c68', tail: '#4d3b2d', mark: '#5f4a37', marks: '5 15' }, { id: 'toby', name: 'Toby', pet: 'he', fur: '#dd8238', tail: '#fff3df', mark: '#b55f22', marks: '5 15' },
  { id: 'lene', name: 'Lene', pet: 'she', fur: '#fff8ec', tail: '#cf7f3d', mark: '#cf7f3d', marks: '20 60' }, { id: 'cassian', name: 'Cassian', pet: 'he', fur: '#3a3237', tail: '#6b5c66', mark: '#4c4249', marks: '3 14', edge: true },
  { id: 'triscuit', name: 'Triscuit', pet: 'she', fur: '#9a9484', tail: '#48443f', mark: '#5c574d', marks: '4 9' }];
export const DOGS = [{ name: 'Winston', pet: 'he' }, { name: 'Umbreon', pet: 'she' }, { name: 'Buster', pet: 'he' }];
export const face = (kind: number, shut = false) => catFace(WHO[kind].id, shut ? 'shut' : 'head');
const put = (svg: string, x: number, y: number, w: number, h = w) => svg.replace('<svg', `<svg x="${x}" y="${y}" width="${w}" height="${h}"`);
const mid = ([x, y]: Spot): Spot => [x * S + 30, y * S + 30];

// ---- Cats ----
/** The line a cat is drawn along, from its tail to its nose, then on along the squares it walks and out by `side`. */
export function track(c: Cat, cells: Spot[] = [], side?: Way): Spot[] { const p = [...body(c)].reverse().concat(cells).map(mid); if (side !== undefined) { const [x, y] = p.at(-1)!, [dx, dy] = STEP[side]; p.push([x + dx * S * 4.500, y + dy * S * 4.500]); } if (p.length === 1) p.push([p[0][0] + STEP[c.way][0] * 0.1, p[0][1] + STEP[c.way][1] * 0.1]); return p; }
export type Pose = { d: string; head: [number, number, number]; tail: [number, number, number] };
/** The stretch of a track between two distances from its start. */
export function pose(p: Spot[], from: number, to: number): Pose {
  const out: Spot[] = []; let at = 0, a0 = 0, a1 = 0;
  for (let i = 1; i < p.length; i++) {
    const [x, y] = p[i - 1], [u, v] = p[i], n = Math.hypot(u - x, v - y) || 1, spot = (s: number): Spot => [x + (u - x) * (s - at) / n, y + (v - y) * (s - at) / n], turn = Math.atan2(v - y, u - x) * 180 / Math.PI;
    if (!out.length && from < at + n) { out.push(spot(from)); a0 = turn; }
    if (out.length) { if (to <= at + n || i === p.length - 1) { out.push(spot(Math.min(to, at + n))); a1 = turn; break; } out.push([u, v]); }
    at += n;
  }
  const r = (n: number) => Math.round(n * 10) / 10, [hx, hy] = out.at(-1)!, [tx, ty] = out[0];
  return { d: 'M' + out.map(([x, y]) => `${r(x)} ${r(y)}`).join('L'), head: [r(hx), r(hy), a1], tail: [r(tx), r(ty), a0] };
}
export const long = (c: Pick<Cat, 'len'>) => Math.max(0.1, (c.len - 1) * S);
const spin = ([x, y, a]: [number, number, number]) => `translate(${x} ${y}) rotate(${a})`;
const Z = '<g class="zz" fill="#fffdf4" stroke="#2b2a33" stroke-width="4" paint-order="stroke" stroke-linejoin="round" font-weight="900" font-family="ui-rounded,system-ui,sans-serif"><text x="14" y="-14" font-size="22">Z</text><text x="25" y="-27" font-size="14">z</text></g>';
export function catArt(c: Cat, p = pose(track(c), 0, long(c)), blink = false): string {
  const w = WHO[c.kind], kit = !!c.kit, wide = kit ? 40 : 46, b = (color: string, size: number, more = '') => `<path class="b" d="${p.d}" stroke="${color}" stroke-width="${size}" fill="none" stroke-linejoin="round" stroke-linecap="round" ${more}/>`, size = kit ? 42 : 50;
  const spine = kit ? '' : `<path class="b" d="${p.d}" stroke="${w.mark}" stroke-width="${wide - 8}" stroke-dasharray="${w.marks}" fill="none" stroke-linejoin="round"/>${w.id === 'lene' ? `<path class="b" d="${p.d}" stroke="#3a3237" stroke-width="30" stroke-dasharray="0 34 16 60" fill="none"/>` : ''}`;
  return `${w.edge ? b('#fff3dc', wide + 11) : ''}${b(INK, wide + 7)}${b(w.fur, wide)}${spine}
    <g class="tail" transform="${spin(p.tail)}"><g class="wag"><path d="M-13 6Q-26 3 -22 -9Q-17 -19 -5 -15" ${line(kit ? 12 : 14)} fill="none"/><path d="M-13 6Q-26 3 -22 -9Q-17 -19 -5 -15" stroke="${w.fur}" stroke-width="${kit ? 7 : 9}" fill="none" stroke-linecap="round"/><path d="M-15 -16Q-11 -17 -5 -15" stroke="${w.tail}" stroke-width="${kit ? 7 : 9}" fill="none" stroke-linecap="round"/></g></g>
    <g class="feet" transform="${spin(p.head)}"><circle cx="19" cy="-15" r="7" fill="${w.fur}" ${line(2.4)}/><circle cx="19" cy="15" r="7" fill="${w.fur}" ${line(2.4)}/></g>
    <g class="head" transform="translate(${p.head[0]} ${p.head[1]})">${put(face(c.kind, !!c.nap || blink), -size / 2, -size / 2 - 1, size)}</g>
    <g class="nose" transform="${spin(p.head)}"><path d="M19 -9L31 0L19 9Z" fill="${c.nap ? '#c9c4b8' : '#ffd257'}" stroke="${INK}" stroke-width="2.600" stroke-linejoin="round"/></g>
    ${kit ? `<g transform="translate(${p.head[0]} ${p.head[1]})" class="badge"><circle cx="-18" cy="18" r="9" fill="#ffd257" ${line(2)}/><path d="M-22 19A4.500 4.500 0 1 1 -17 22.500M-18 26.500L-21.500 22.500L-16.500 20" ${line(2)} fill="none"/></g>` : ''}${c.nap ? `<g transform="translate(${p.head[0]} ${p.head[1]})">${Z}</g>` : ''}`;
}
/** Moves a drawn cat along, without drawing it again. */
export function shift(g: Element, p: Pose) {
  g.querySelectorAll('.b').forEach(e => e.setAttribute('d', p.d)); const set = (q: string, v: string) => g.querySelector(q)?.setAttribute('transform', v);
  set('.tail', spin(p.tail)); set('.feet', spin(p.head)); set('.nose', spin(p.head)); set('.head', `translate(${p.head[0]} ${p.head[1]})`); set('.badge', `translate(${p.head[0]} ${p.head[1]})`);
}
export const hits = (cells: Spot[]) => cells.map(([x, y]) => `<rect x="${x * S + 1}" y="${y * S + 1}" width="58" height="58" fill="transparent"/>`).join('');
export function dogArt(d: Dog, left: number): string {
  const [[x, y], [u, v]] = dogBody(d).map(mid), run = (c: string, w: number) => `<path d="M${x} ${y}L${u} ${v}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`, a = d.flat ? 0 : 90;
  return `${run('#fff3dc', 58)}${run(INK, 54)}${run('#35323b', 47)}<g transform="translate(${u} ${v}) rotate(${a})"><path d="M18 -3Q29 -4 27 -15" stroke="#fff3dc" stroke-width="12" stroke-linecap="round" fill="none"/><path d="M14 -3Q29 -4 27 -15" stroke="#35323b" stroke-width="8" stroke-linecap="round" fill="none"/></g>${put(dogFace(d.who), x - 24, y - 28, 48, 56)}
    <circle cx="${u}" cy="${v}" r="15" fill="#fffaf0" ${line(3)}/><text x="${u}" y="${v + 7.500}" text-anchor="middle" font-size="21" font-weight="900" font-family="ui-rounded,system-ui,sans-serif" fill="${INK}">${left}</text>`;
}

// ---- Couches ----
const chev = (x: number, y: number, way: number, size: number, color: string, wide: number) => `<path d="M${-size * 0.6} ${-size}L${size * 0.6} 0L${-size * 0.6} ${size}" transform="translate(${x} ${y}) rotate(${(way - 1) * 90})" stroke="${color}" stroke-width="${wide}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
export const EDGE = 27;
export function couchArt(l: Pick<Level, 'w' | 'h' | 'gaps' | 'turn'>, r: Room): string {
  const W = l.w * S, H = l.h * S, seams = Array.from({ length: l.w - 1 }, (_, i) => `M${(i + 1) * S} 3V${H - 3}`).join('') + Array.from({ length: l.h - 1 }, (_, i) => `M3 ${(i + 1) * S}H${W - 3}`).join('');
  const shade = `<rect x="-20" y="-14" width="${W + 40}" height="${H + 40}" rx="26" fill="#0002"/>`;
  const seat = `<rect x="${l.gaps ? -2 : -10}" y="${l.gaps ? -2 : -10}" width="${W + (l.gaps ? 4 : 20)}" height="${H + (l.gaps ? 4 : 20)}" rx="${l.gaps ? 10 : 22}" fill="${r.seat}" ${line(l.gaps ? 3 : 4)}/><path d="${seams}" stroke="${r.seam}" stroke-width="2.500"/>`;
  if (!l.gaps) return `${shade}${seat}`;
  const doors = l.gaps.map(g => { const d = gapAt(g), [x, y] = mid([d.x(l.w), d.y(l.h)]), [dx, dy] = STEP[d.side]; return `<g transform="translate(${x + dx * 30} ${y + dy * 30}) rotate(${(d.side - 1) * 90})"><rect x="-1" y="-28" width="25" height="56" rx="5" fill="#fff0cf" ${line(3)}/><path d="M4 -21V21" stroke="#d9774f" stroke-width="3" stroke-dasharray="4 4"/>${chev(14, 0, 1, 8, '#d9774f', 5)}</g>`; }).join('');
  const arrows = l.turn ? lane(l).map(q => chev(q.x * S + 30, q.y * S + 30, q.way, 10, '#fff8e6', 5)).join('') : '';
  return `${shade}<rect x="-22" y="-22" width="${W + 44}" height="${H + 44}" rx="22" fill="${r.rim}" ${line(4)}/><rect x="-14" y="-14" width="${W + 28}" height="${H + 28}" rx="16" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="3"/>${seat}<g opacity=".85">${arrows}</g>${doors}`;
}
/** A couch from the front, with whoever is on it. Box 0 0 320 130. */
export function front(r: Room, who: number[], room = 0): string {
  const props = ['<rect x="18" y="10" width="54" height="44" rx="4" fill="#bfe0f2" stroke="#2b2a33" stroke-width="3"/><path d="M45 10V54M18 32H72" stroke="#2b2a33" stroke-width="2.500"/>', '<circle cx="42" cy="32" r="17" fill="#ffe08a" stroke="#2b2a33" stroke-width="3"/><path d="M42 6V10M42 54V58M16 32H20M64 32H68M24 14L27 17M57 47L60 50M60 14L57 17M27 47L24 50" stroke="#ffe08a" stroke-width="4" stroke-linecap="round"/>', '<path d="M12 50H76" stroke="#2b2a33" stroke-width="6"/><path d="M18 47V22M28 47V18M37 47V24M47 47V15M58 47L66 22" stroke="#d9774f" stroke-width="8"/><path d="M28 47V18M58 47L66 22" stroke="#7fb4a0" stroke-width="8"/>', '<path d="M42 16A17 17 0 1 0 52 43A14 14 0 0 1 42 16Z" fill="#ffe6a8" stroke="#2b2a33" stroke-width="3" stroke-linejoin="round"/>', '<rect x="16" y="14" width="58" height="40" rx="4" fill="#fbf3e2" stroke="#2b2a33" stroke-width="3"/><path d="M36 42Q34 34 45 33Q56 34 54 42Q45 47 36 42Z" fill="#a4545a"/><circle cx="34" cy="30" r="4" fill="#a4545a"/><circle cx="41" cy="24" r="4" fill="#a4545a"/><circle cx="49" cy="24" r="4" fill="#a4545a"/><circle cx="56" cy="30" r="4" fill="#a4545a"/>', '<path d="M16 54L45 8L74 54Z" fill="#3b4672" stroke="#2b2a33" stroke-width="3" stroke-linejoin="round"/><circle cx="45" cy="34" r="3" fill="#ffe6a8"/><circle cx="34" cy="46" r="2" fill="#ffe6a8"/><circle cx="55" cy="45" r="2" fill="#ffe6a8"/>'][room];
  const n = who.length, heads = who.map((k, i) => put(face(k, i % 3 === 2), 160 + (i - (n - 1) / 2) * (n > 4 ? 36 : 41) - 24, 22 + (i % 2) * 5, 48)).join('');
  return `<rect width="320" height="130" fill="${r.floor}"/><rect width="320" height="92" fill="${r.seam}" opacity=".45"/><path d="M0 92H320" stroke="${INK}" stroke-opacity=".35" stroke-width="3"/>${props}<ellipse cx="160" cy="119" rx="128" ry="7" fill="#0003"/>
    <path d="M62 108V118M258 108V118" ${line(8)}/><path d="M66 40Q66 30 78 30H242Q254 30 254 40V80H66Z" fill="${r.rim}" ${line(3.5)}/>${heads}<path d="M66 74H254V92H66Z" fill="${r.seat}" ${line(3)}/><path d="M160 74V92" ${line(2.500)}/><path d="M64 90H256V110H64Z" fill="${r.rim}" ${line(3.5)}/><rect x="40" y="56" width="30" height="55" rx="13" fill="${r.rim}" ${line(3.5)}/><rect x="250" y="56" width="30" height="55" rx="13" fill="${r.rim}" ${line(3.5)}/>`;
}
export const lap = () => `<svg viewBox="-24 -8 150 112" aria-hidden="true">${catLying('midna', 'shut')}</svg>`;
export const bowl = `<svg viewBox="0 0 60 40" aria-hidden="true"><path d="M12 15Q30 -3 48 15Z" fill="#a4683c" ${line(2.6)}/><circle cx="24" cy="9" r="3" fill="#c98a55"/><circle cx="34" cy="8" r="3" fill="#c98a55"/><path d="M4 14H56L49 34Q48 37 44 37H16Q12 37 11 34Z" fill="#e2574c" ${line(2.6)}/><path d="M24 26Q30 20 36 26Q30 32 24 26ZM36 26L41 22V30Z" fill="#fff3dc"/></svg>`;
export const fish = (c: string) => `<svg viewBox="0 0 24 16" aria-hidden="true"><path d="M2 8Q9 0 16 8L22 3V13L16 8Q9 16 2 8Z" fill="${c}" ${line(1.6)}/></svg>`;
/** The small picture on a card about something new. */
export function newArt(k: New, r: Room): string {
  const cat = (c: Partial<Cat>) => `<g>${catArt({ id: 0, x: 0, y: 0, len: 2, way: 1, kind: 1, ...c } as Cat)}</g>`, box = (l: Pick<Level, 'w' | 'h' | 'gaps' | 'turn'>, inner: string) => `<svg viewBox="-30 -30 ${l.w * S + 60} ${l.h * S + 60}" aria-hidden="true">${couchArt(l, r)}${inner}</svg>`;
  if (k === 'walk') return box({ w: 3, h: 2, gaps: null, turn: false }, cat({ x: 1 }) + cat({ x: 1, y: 1, way: 3, kind: 0 }));
  if (k === 'gaps') return box({ w: 3, h: 2, gaps: [11], turn: false }, cat({ x: 1, y: 1 }) + cat({ x: 0, y: 0, len: 1, kind: 4, way: 3 }));
  if (k === 'turn') return box({ w: 4, h: 3, gaps: [11], turn: true }, cat({ x: 1, y: 1, way: 0, kind: 0 }));
  if (k === 'nap') return box({ w: 3, h: 2, gaps: null, turn: false }, cat({ x: 1, y: 1, nap: true, kind: 2 }));
  if (k === 'dog') return box({ w: 3, h: 2, gaps: null, turn: false }, dogArt({ x: 0, y: 1, flat: true, who: 0, n: 3 }, 3));
  return box({ w: 3, h: 2, gaps: null, turn: false }, cat({ x: 1, y: 1, len: 1, kit: true, kind: 1 }));
}
export const HINT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 17Q9 14.500 7.500 13Q5.500 11 5.500 8.500A6.500 6.500 0 0 1 18.500 8.500Q18.500 11 16.500 13Q15 14.500 15 17ZM10 21H14"/></svg>';
export const UNDO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5L4 10L9 15M4 10H15Q20 10 20 15T15 20H11"/></svg>';
export const AGAIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12A7 7 0 1 1 16.500 6.600M17 2.500V7H12.500"/></svg>';
