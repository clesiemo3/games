// Achievements, for every game. Each game lists its own in `src/feats.ts`; the page at /games/achievements/ reads those same lists.
// What was earned lives in the game's own save as `feats` (sorted ids), so it follows a player who signs in, with no service of its own.
// In a game: `const feats = startFeats(FEATS, () => save, keep)`, `feats.check()` in `after.keep` and once at the start,
// `feats.earn('id')` for a special challenge, `feats.panel(element)` in "Your progress". Every game's list adds up to 500 points.
export type Feat = {
  id: string; name: string; how: string; points: number;
  special?: boolean; // a challenge beyond playing through
  secret?: boolean; // `how` stays hidden until it is earned
  when?: (save: any) => boolean; // read from the save, so old progress counts at once. Without it, the game calls `earn`.
  count?: (save: any) => [have: number, need: number]; // for a progress bar; also earns it when full, if there is no `when`
};
export type FeatList = { game: string; title: string; key: string; list: Feat[] }; // folder name, name, name of its save in localStorage
export const TOTAL = 500, SCORES = 'feats:scores';

/** `feats` as found in a save, which may come from somebody else. Ids this version does not know are kept: a newer copy may have earned them. */
export const cleanFeats = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && /^[a-z0-9-]{1,40}$/.test(x)))].slice(0, 200).sort() : []);
export function progress(f: Feat, save: any): [number, number] | null {
  try { const c = f.count?.(save); return c && c.every(Number.isFinite) ? [Math.max(0, Math.min(c[0], c[1])), c[1]] : null; } catch { return null; }
}
/** Whether the save itself shows it. A missing part of an old save means no. */
export function shows(f: Feat, save: any): boolean {
  try { if (f.when) return f.when(save) === true; } catch { return false; }
  const c = progress(f, save); return !!c && c[1] > 0 && c[0] >= c[1];
}
export function earned(list: FeatList, save: any): Set<string> {
  const kept = cleanFeats(save?.feats);
  return new Set(list.list.filter(f => kept.includes(f.id) || shows(f, save)).map(f => f.id));
}
export const points = (list: FeatList, got: Set<string>) => list.list.reduce((n, f) => n + (got.has(f.id) ? f.points : 0), 0);

const css = `.feat-toast{position:fixed;inset:calc(env(safe-area-inset-top,0px) + var(--feat-top,10px)) 0 auto;margin:0 auto;width:fit-content;max-width:min(92vw,380px);box-sizing:border-box;border:2px solid #f3c969;border-radius:16px;padding:9px 16px 10px;background:#173b3a;color:#fbf3e2;font:15px/1.3 ui-rounded,'SF Pro Rounded',system-ui,sans-serif;text-align:center;pointer-events:none;overflow:visible;box-shadow:0 6px 20px #0006;animation:feat-in .3s}
.feat-toast b{display:block;font-size:1.1em;color:#f3c969}@keyframes feat-in{from{opacity:0;transform:translateY(-24px)}}@media (prefers-reduced-motion:reduce){.feat-toast{animation:none}}
.feats{color:inherit;text-align:start;margin-top:14px;padding-top:12px;border-top:1px solid #8886}.feats summary{min-height:44px;display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer;font-weight:700}.feats summary::after{content:'▾'}.feats[open] summary::after{content:'▴'}
.feats ul{list-style:none;margin:0;padding:0}.feats li{display:grid;grid-template-columns:28px 1fr auto;gap:2px 8px;padding:8px 0;border-top:1px solid #8883;font-size:.9em;line-height:1.35}.feats li:not(.got){opacity:.72}.feats li b,.feats li small{display:block}.feats li small{font-size:.92em}.feats a{display:inline-flex;align-items:center;min-height:44px;color:inherit;font-weight:700}`;
const el = (tag: string, text = '', cls = '') => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };

export function startFeats(list: FeatList, save: () => any, keep: () => void) {
  const queue: [string, string][] = []; let showing = false, first = true;
  const style = document.createElement('style'); style.textContent = css; document.head.append(style);
  function next() {
    const now = queue.shift(); if (!now) { showing = false; return; }
    showing = true;
    const t = el('div', '', 'feat-toast'); t.setAttribute('role', 'status'); t.append(el('b', now[0]), el('span', now[1]));
    t.setAttribute('popover', 'manual'); document.body.append(t);
    try { t.showPopover(); } catch { t.removeAttribute('popover'); } // a popover lies above open windows
    setTimeout(() => { t.remove(); next(); }, 3200);
  }
  const toast = (a: string, b: string) => { queue.push([a, b]); if (!showing) next(); };
  function add(got: Feat[]) {
    const s = save(), kept = cleanFeats(s?.feats), fresh = got.filter(f => !kept.includes(f.id));
    if (s && fresh.length) {
      s.feats = [...kept, ...fresh.map(f => f.id)].sort();
      const sum = fresh.reduce((n, f) => n + f.points, 0);
      if (fresh.length > 2) toast(`${fresh.length} achievements`, `${first ? 'Already earned: ' : ''}${sum} points`);
      else for (const f of fresh) toast(f.name, `Achievement: ${f.points} points`);
      keep();
    }
    try { const all = JSON.parse(localStorage.getItem(SCORES) ?? '{}'); all[list.game] = points(list, earned(list, save())); localStorage.setItem(SCORES, JSON.stringify(all)); } catch { /* fine */ }
  }
  return {
    /** Looks for anything the save now shows. Cheap: call it after every save. */
    check() { const s = save(); if (s) add(list.list.filter(f => !s.feats?.includes(f.id) && shows(f, s))); first = false; },
    /** A special challenge was met. Calling it again does nothing. */
    earn(id: string) { const f = list.list.find(f => f.id === id); if (f && !save()?.feats?.includes(id)) add([f]); },
    has: (id: string) => !!save()?.feats?.includes(id),
    panel(at: HTMLElement) {
      const s = save(), got = earned(list, s), box = document.createElement('details'), ul = document.createElement('ul'), sum = document.createElement('summary');
      box.className = 'feats'; sum.append(el('span', `Achievements: ${got.size} of ${list.list.length}`), el('span', `${points(list, got)} / ${TOTAL}`)); sum.lastElementChild!.setAttribute('style', 'margin-inline-start:auto');
      for (const f of list.list) {
        const on = got.has(f.id), c = on ? null : progress(f, s), li = el('li', '', on ? 'got' : ''), text = document.createElement('span');
        text.append(el('b', f.name + (f.special ? ' ✦' : '')), el('small', f.secret && !on ? 'A secret. Keep playing.' : f.how + (c ? ` (${c[0]} of ${c[1]})` : '')));
        const mark = el('span', on ? '🏆' : '○'); mark.setAttribute('aria-label', on ? 'Earned' : 'Not yet');
        li.append(mark, text, el('span', String(f.points))); ul.append(li);
      }
      const a = document.createElement('a'); a.href = '/games/achievements/'; a.textContent = 'Achievements in every game';
      box.append(sum, ul, a); at.replaceChildren(box);
    },
  };
}
