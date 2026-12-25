// Small drawings for buttons. SVG text, no files.
const svg = (inside: string, box = 24) => `<svg viewBox="0 0 ${box} ${box}" aria-hidden="true">${inside}</svg>`;
export const icons = {
  pause: svg('<rect x="5" y="4" width="5" height="16" rx="1.6" fill="currentColor"/><rect x="14" y="4" width="5" height="16" rx="1.6" fill="currentColor"/>'),
  play: svg('<path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.5z" fill="currentColor"/>'),
  back: svg('<path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>'),
  sound: svg('<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.6 6a8.6 8.6 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'),
  mute: svg('<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'),
  cloud: svg('<path d="M7 18.500h10.200a4.200 4.200 0 0 0 .6-8.350A6 6 0 0 0 6.300 9.700 4.450 4.450 0 0 0 7 18.500z" fill="currentColor"/>'),
  coin: svg('<circle cx="12" cy="12" r="10" fill="#d98e14"/><circle cx="12" cy="11.2" r="9.4" fill="#ffc93c"/><circle cx="12" cy="11.2" r="6.4" fill="none" stroke="#e09f1f" stroke-width="1.8"/><path d="M12 7.6l1.1 2.3 2.5.3-1.8 1.7.5 2.5-2.3-1.2-2.3 1.2.5-2.5-1.8-1.7 2.5-.3z" fill="#e09f1f"/>'),
  lock: svg('<rect x="5" y="10" width="14" height="10" rx="2.4" fill="currentColor"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10" fill="none" stroke="currentColor" stroke-width="2.4"/>'),
  crown: svg('<path d="M3 8l4.5 4L12 5l4.500 7L21 8l-1.800 11H4.800z" fill="currentColor"/>'),
  hand: svg('<path d="M22 44V14a4 4 0 0 1 8 0v14l10 2.500a6 6 0 0 1 4.500 6.500l-1.500 9a10 10 0 0 1-10 8H27a10 10 0 0 1-8-4L10.500 38.500a3.600 3.600 0 0 1 5.500-4.500z" fill="#fffaf0" stroke="#2b2440" stroke-width="3" stroke-linejoin="round"/>', 56),
  start: svg('<rect x="13" y="4" width="14" height="13" rx="2" fill="#f6b93b"/><rect x="11.500" y="14.500" width="17" height="3" rx="1" fill="#2b2440"/><circle cx="20" cy="22" r="6" fill="#e9b48c"/><path d="M10 38v-5a7 7 0 0 1 7-6h6a7 7 0 0 1 7 6v5z" fill="#0f9b8e"/><circle cx="20" cy="4" r="3" fill="#e8553f"/><path d="M14 28l12 10M26 28L14 38" stroke="#fffaf0" stroke-width="2"/>', 40),
  damage: svg('<circle cx="14" cy="26" r="9" fill="#5cbf4a"/><circle cx="27" cy="20" r="8" fill="#7ed957"/><circle cx="18" cy="12" r="7" fill="#7ed957"/><circle cx="16" cy="10" r="2" fill="#d6ffc4"/><circle cx="25" cy="17" r="2.300" fill="#d6ffc4"/>', 40),
  rate: svg('<path d="M9 33h22M10 28c0-4 20-2 20-6S10 24 10 19s20-2 20-6-20-1-20-5" fill="none" stroke="#7f8ba3" stroke-width="4" stroke-linecap="round"/>', 40),
  gates: svg('<rect x="7" y="11" width="26" height="22" fill="#1f8fe0"/><path d="M7 36V7M33 36V7" stroke="#fffaf0" stroke-width="5" stroke-linecap="round"/><path d="M7 36V7M33 36V7" stroke="#c9bfa8" stroke-width="1.500"/><path d="M20 16v12M14 22h12" stroke="#fff" stroke-width="4" stroke-linecap="round"/>', 40),
};
