// Numbers and times the way people read them.
const UNITS = ['', 'K', 'M', 'B', 'T'];
/** 950, 12.3K, 4.51M, then letters in pairs: aa, ab, and so on. */
export function short(n: number): string {
  if (!(n > 0)) return '0'; if (n < 9.95 && n % 1 > 0.04) return n.toFixed(1); if (n < 999.5) return String(Math.round(n));
  let k = Math.floor(Math.log10(n) / 3 + 1e-9), m = n / 10 ** (k * 3); if (m >= 999.5) { k++; m /= 1000; }
  const unit = UNITS[k] ?? String.fromCharCode(97 + Math.floor((k - 5) / 26), 97 + (k - 5) % 26);
  return (m < 9.995 ? m.toFixed(2) : m < 99.95 ? m.toFixed(1) : m.toFixed(0)) + unit;
}
export const span = (sec: number) => { const m = Math.max(1, Math.round(sec / 60)), h = Math.floor(m / 60); return h ? `${h} hour${h > 1 ? 's' : ''}${m % 60 ? ` ${m % 60} min` : ''}` : `${m} minute${m > 1 ? 's' : ''}`; };
export const percent = (v: number) => `${v < 0 ? '−' : '+'}${Math.round(Math.abs(v) * 100)}%`;
