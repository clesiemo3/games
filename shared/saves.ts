// The part of saves a player sees: a small panel for the game's settings, and the return from Google.
// In a game: `const saves = startSaves({ ... })`, `saves.changed()` after each save, `saves.panel(element)` in its settings.
import { b64, connect, LOGIN, random, type Ask, type Setup } from './sync.ts';

const css = `.saves{margin-top:14px;padding-top:12px;border-top:1px solid #8886;text-align:left}.saves p,.saves-ask p{margin:0 0 10px;font-size:.9em;line-height:1.4}
.saves button,.saves-ask button{font:inherit;color:inherit;min-height:44px;padding:8px 14px;margin:0 8px 8px 0;border:1px solid currentColor;border-radius:12px;background:none;cursor:pointer;touch-action:manipulation}
.saves button.g{display:inline-flex;gap:10px;align-items:center;background:#fff;color:#1f1f1f;border-color:#747775;font-weight:500}.saves svg{width:20px;height:20px}
.saves input{font:inherit;font-size:16px;width:9em;min-height:44px;padding:0 10px;margin:0 8px 8px 0;box-sizing:border-box;border:1px solid currentColor;border-radius:12px;text-transform:uppercase;background:#fff;color:#1f1f1f;user-select:text;-webkit-user-select:text}
.saves summary{padding:13px 0;font-size:.9em;cursor:pointer}
.saves-ask{margin:auto;height:fit-content;max-height:calc(100dvh - 24px);overflow:auto;border:0;border-radius:20px;padding:22px;width:min(92vw,400px);box-sizing:border-box;background:#fff;color:#1f1f1f;font:17px/1.4 system-ui,sans-serif}.saves-ask::backdrop{background:#000a}
.saves-ask h2{margin:0 0 10px;font-size:1.25em}.saves-ask button{display:block;width:100%;margin:8px 0 0}.saves-ask b{display:block;font-size:1.7em;letter-spacing:.12em;text-align:center;user-select:all}`;
const G = `<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>`;

/** Games listen for taps and keys everywhere, and some switch off text selection. None of that belongs in here. */
const apart = (el: HTMLElement) => { for (const t of ['click', 'keydown', 'contextmenu', 'selectstart', 'dblclick']) el.addEventListener(t, e => e.stopPropagation()); };

const ask: Ask = (title, text, answers) => new Promise(done => {
  const d = document.createElement('dialog'), h = document.createElement('h2'), p = document.createElement('p');
  d.className = 'saves-ask'; h.textContent = title; p.textContent = text; d.append(h, p);
  // A sign-in code is shown large.
  if (/^[A-Z2-9]{8}$/.test(answers[0]!)) { const b = document.createElement('b'); b.textContent = answers.shift()!; d.append(b); }
  answers.forEach((a, i) => { const b = document.createElement('button'); b.textContent = a; b.onclick = () => { d.returnValue = String(i); d.close(d.returnValue); }; d.append(b); });
  d.onclose = () => { d.remove(); done(d.returnValue ? Number(d.returnValue) : -1); };
  apart(d);
  document.body.append(d); d.showModal();
});

export function startSaves(setup: Setup) {
  const sync = connect(setup, ask);
  const login = () => { try { return JSON.parse(localStorage.getItem(LOGIN) ?? 'null') as { verifier: string; was: string; at: number } | null; } catch { return null; } };
  let shown: HTMLElement | null = null, problem = '';
  if (!sync.on) return { changed() {}, panel() { return false; } };
  const style = document.createElement('style'); style.textContent = css; document.head.append(style);

  // Coming back from Google. This runs before the game reads its address, and puts back what was there.
  const back = /^#signin=(\w*)$/.exec(location.hash)?.[1];
  if (back !== undefined) {
    const was = login();
    try { history.replaceState(null, '', location.pathname + location.search + (was?.was ?? '')); } catch { /* fine */ }
    void (async () => {
      if (!back) { try { localStorage.removeItem(LOGIN); } catch { /* fine */ } return void ask('Not signed in', 'Google did not finish the sign-in. Your progress is still saved on this device.', ['OK']); }
      try { if (await sync.signIn(back)) { draw(); return void ask('Signed in', 'Your progress will now follow you to any device where you sign in.', ['Play']); } } catch { /* below */ }
      // Google came back to a different browser than the one that asked, as home screen icons can do.
      void ask('One more step', 'If you started from a home screen icon, go back to it, open the place where you signed in and type this code. It works for ten minutes.', [back, 'OK']);
    })();
  } else void sync.run(true);

  document.addEventListener('visibilitychange', () => { if (document.hidden) void sync.run(); else if (sync.stale()) void sync.run(true); else draw(); });
  addEventListener('online', () => void sync.run(true));
  sync.onStatus(draw);

  async function google() {
    const verifier = random(32), challenge = b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
    localStorage.setItem(LOGIN, JSON.stringify({ verifier, was: location.hash, at: Date.now() }));
    location.href = `${sync.service}/login?back=${encodeURIComponent(location.origin + location.pathname + location.search)}&challenge=${challenge}`;
  }
  const acts: Record<string, () => unknown> = {
    google, out: sync.signOut,
    code: async () => { if (!await sync.signIn(shown!.querySelector('input')!.value)) throw new Error('no login'); },
    erase: async () => { if (await ask('Delete your cloud saves?', 'This deletes your saves for every game, and signs you out everywhere. It cannot be undone. Progress on this device stays.', ['Delete them', 'Keep them']) === 0) await sync.erase(); },
    swap: async () => { await sync.spare(true); },
  };
  function draw() {
    if (!shown?.isConnected) return;
    const waiting = !sync.me() && Date.now() - (login()?.at ?? 0) < 10 * 60_000;
    if (shown.contains(document.activeElement) && document.activeElement?.tagName === 'INPUT' && waiting) return; // typing a code
    const private_ = '<details><summary>What is stored?</summary><p>Your saves for these games, when they were saved, and the account number Google gives us. Not your name, email or photo. Nobody else can see it, and you can delete it here at any time.</p></details>';
    shown.className = 'saves';
    shown.innerHTML = sync.me()
      ? `<p role="status">${{ fine: 'Signed in. Your progress follows you between devices.', waiting: 'Signed in, but the save service can’t be reached. Your progress is safe on this device and will be sent later.', refused: 'Signed in, but this game’s save could not be sent. Your progress is safe on this device.' }[sync.status()]}</p>
        <button data-saves="out">Sign out</button><button data-saves="erase">Delete my cloud saves</button>${private_}`
      : `<p>Your progress is saved on this device. Sign in if you want it on your other devices too.</p><button class="g" data-saves="google">${G}Sign in with Google</button>
        ${waiting ? '<p>Were you given a code?</p><input aria-label="Sign-in code" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false"><button data-saves="code">Use code</button>' : ''}${private_}`;
    if (problem) { const p = document.createElement('p'); p.setAttribute('role', 'alert'); p.textContent = problem; shown.prepend(p); }
    const at = shown;
    if (sync.me() && !setup.merge) sync.spare().then(yes => { if (yes && at.isConnected) at.querySelector('[data-saves=out]')?.insertAdjacentHTML('beforebegin', '<button data-saves="swap">Bring back my other game</button>'); }, () => {});
  }
  return {
    changed: sync.changed,
    /** Fills `at` with the sign-in button or what is signed in. False when saves are switched off, so the game can say its own words. */
    panel(at: HTMLElement) {
      shown = at; problem = ''; draw(); apart(at);
      at.onclick = async e => {
        const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-saves]');
        if (!b) return;
        b.disabled = true; problem = '';
        try { await acts[b.dataset.saves!]!(); } catch { problem = b.dataset.saves === 'code' ? 'That code didn’t work. Check it, or sign in again.' : 'That didn’t work. Please try again in a while.'; }
        b.disabled = false; (document.activeElement as HTMLElement | null)?.blur(); draw();
      };
      return true;
    },
  };
}
