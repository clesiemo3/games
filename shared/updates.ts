// "Check for updates": says which version this is, whether a newer one is out, and fetches it. Nothing reloads unless the player asks.
// scripts/build.sh writes each game's version into the game itself and into version.json beside it. No service is needed.
// In a game: `const updates = startUpdates(import.meta.env.VITE_BUILD)` before its address is read, `updates.panel(element)` in its settings.
const PARAM = 'update';
/** Without the mark that `update` leaves in the address, so it never ends up in a bookmark or a shared link. */
export function tidy(search: string) { const q = new URLSearchParams(search); if (!q.has(PARAM)) return search; q.delete(PARAM); return q.size ? '?' + q : ''; }

/** The version that is out now, or null if there is no telling, such as without internet. */
export async function newest(get: typeof fetch = fetch): Promise<string | null> {
  try {
    const r = await get('./version.json?at=' + Date.now(), { cache: 'no-store', signal: AbortSignal.timeout(5000) });
    const v = r.ok ? (await r.json())?.version : null;
    return typeof v === 'string' && /^[\w -]{1,40}$/.test(v) ? v : null;
  } catch { return null; }
}

/** Opens the page again as it is now on the site. Games save when their page closes, and progress does not belong to a version. */
export async function update() {
  // Replaces the browser's kept copy, for next time. The new address then gets past any copy kept elsewhere on the way.
  try { await fetch(location.pathname + tidy(location.search), { cache: 'reload', signal: AbortSignal.timeout(5000) }); } catch { /* the new address may still work */ }
  const q = new URLSearchParams(location.search); q.set(PARAM, Date.now().toString(36));
  location.replace(`${location.pathname}?${q}${location.hash}`);
}

/** What updating now would cost, such as ' Updating ends this run.' Set by `startUpdates`. */
export let cost = () => '';

/** `loses` says in a few words what the save does not keep at this moment, or ''. */
export function startUpdates(version: string | undefined, loses = cost) {
  cost = loses;
  if (tidy(location.search) !== location.search) try { history.replaceState(null, '', location.pathname + tidy(location.search) + location.hash); } catch { /* fine */ }
  return {
    /** A small line at `at`. Stays empty where there is no version, such as `npm run dev`. */
    panel(at: HTMLElement) {
      at.style.textAlign = 'start';
      if (!version) return at.replaceChildren();
      const line = document.createElement('p'), words = document.createElement('span'), b = document.createElement('button');
      const plain = 'color:inherit;font:inherit;background:none;border:0;border-radius:0;box-shadow:none;padding:0;min-height:44px;text-decoration:underline;cursor:pointer;touch-action:manipulation';
      line.style.cssText = 'margin:8px 0 0;font-size:.85em;display:flex;flex-wrap:wrap;align-items:center;column-gap:8px'; words.setAttribute('role', 'status');
      words.textContent = `Version ${version}`; b.type = 'button'; b.textContent = 'Check for updates'; b.style.cssText = plain;
      let ready = false;
      b.onclick = async e => {
        e.stopPropagation();
        if (b.disabled) return;
        b.disabled = true;
        if (ready) { b.textContent = 'Updating…'; return update(); }
        b.textContent = 'Checking…';
        const now = await newest();
        ready = !!now && now !== version;
        words.textContent = !now ? 'Could not check. Are you online?' : ready ? 'A newer version is out.' + cost() : `Version ${version} is the newest.`;
        b.textContent = ready ? 'Update now' : 'Check again'; b.disabled = false;
      };
      line.append(words, b); at.replaceChildren(line);
    },
  };
}
