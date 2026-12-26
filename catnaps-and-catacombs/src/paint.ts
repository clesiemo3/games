// Redraws a piece of the page by changing only what is different, so a button under a finger stays the same button.
import { heroFace, heroPicture } from '../../paws-and-parapets/src/art-heroes.ts';
import { ICON, itemPicture, roomPicture } from './art-world.ts';
import { foePicture } from './art-monsters.ts';
import type { HeroId } from './data.ts';
/** A drawing, put in only once: `<i data-pic="cat:wizard">`. Its text is long, so it stays out of what is compared. */
export const pic = (what: string, cls = '') => `<i class="pic ${cls}" data-pic="${what}"></i>`;
function art(what: string): string {
  const [kind, id] = what.split(':');
  switch (kind) { case 'face': return heroFace(id as HeroId); case 'cat': return heroPicture(id as HeroId); case 'foe': return foePicture(id); case 'nap': return foePicture(id, true); case 'item': return itemPicture(id); case 'room': return roomPicture(Number(id)); default: return ICON[id as keyof typeof ICON] ?? ''; }
}
const drawn = new WeakMap<Element, string>(), last = new WeakMap<Element, string>();
function same(a: Node, b: Node) { return a.nodeType === b.nodeType && a.nodeName === b.nodeName; }
function morph(a: Element, b: Element) {
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name) && !(name === 'open' && a.nodeName === 'DETAILS')) a.removeAttribute(name);
  for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  if (b.hasAttribute('data-pic') || b.hasAttribute('data-keep')) return;
  const x = [...a.childNodes], y = [...b.childNodes];
  y.forEach((n, i) => { const o = x[i]; if (!o) a.append(n); else if (!same(o, n)) a.replaceChild(n, o); else if (n.nodeType === 3) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; } else if (n.nodeType === 1) morph(o as Element, n as Element); });
  for (let i = y.length; i < x.length; i++) x[i].remove();
}
export function paint(at: Element, html: string) {
  if (last.get(at) === html) return; last.set(at, html);
  const t = at.cloneNode(false) as Element; t.innerHTML = html; morph(at, t);
  for (const e of at.querySelectorAll('[data-pic]')) { const what = e.getAttribute('data-pic')!; if (drawn.get(e) !== what) { drawn.set(e, what); e.innerHTML = art(what); } }
}
export const repaint = (at: Element) => last.delete(at);
