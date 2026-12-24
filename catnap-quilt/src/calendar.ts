// The Calendar window: past daily quilts and a few numbers. Days are 'YYYY-MM-DD' strings, and all date math is in UTC so clocks changing never matters.
type Stat = { name: string; solved: number; best?: number };
type Options = { month: string; today: string; first: string; done: string[]; codeFor: (day: string) => string; stats: Stat[]; streak: number; longest: number };

const DAY = 86400000;
const number = (day: string) => Date.parse(day + 'T00:00:00Z') / DAY;
const text = (n: number) => new Date(n * DAY).toISOString().slice(0, 10);
const words = (day: string, look: Intl.DateTimeFormatOptions) => new Date(day + 'T00:00:00Z').toLocaleDateString('en-US', { ...look, timeZone: 'UTC' });
const monthName = (month: string) => words(month + '-01', { month: 'long', year: 'numeric' });
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const days = (n: number) => `${n} day${n === 1 ? '' : 's'}`;

export function shiftMonth(month: string, by: number) {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
}
export function daysIn(month: string) {
  return number(shiftMonth(month, 1) + '-01') - number(month + '-01');
}
export function longestStreak(list: string[]) {
  const all = new Set(list.map(number));
  let longest = 0;
  for (const n of all) {
    if (all.has(n - 1)) continue;
    let run = 1;
    while (all.has(n + run)) run++;
    longest = Math.max(longest, run);
  }
  return longest;
}
/** The day a daily quilt belongs to, or null for any other quilt. */
export function dayForCode(code: string, first: string, today: string, codeFor: (day: string) => string) {
  for (let n = number(today); n >= number(first); n--) if (codeFor(text(n)) === code) return text(n);
  return null;
}

export function calendarHtml({ month, today, first, done, codeFor, stats, streak, longest }: Options) {
  const finished = new Set(done), lead = new Date(month + '-01T00:00:00Z').getUTCDay();
  const turn = (by: number, off: boolean) => {
    const to = shiftMonth(month, by), name = by < 0 ? 'Previous' : 'Next';
    return `<button type="button" data-do="month" data-month="${to}" aria-label="${name} month, ${monthName(to)}"${off ? ' disabled' : ''}>${by < 0 ? '‹' : '›'}</button>`;
  };
  const cells = Array.from({ length: daysIn(month) }, (_, i) => {
    const day = `${month}-${String(i + 1).padStart(2, '0')}`, open = day >= first && day <= today, tucked = open && finished.has(day);
    const label = `${words(day, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}${day === today ? ', today' : ''}, ${tucked ? 'finished' : open ? 'not finished' : 'not available'}`;
    const looks = [tucked && 'finished', day === today && 'today'].filter(Boolean).join(' ');
    return `<button type="button"${open ? ` data-code="${codeFor(day)}"` : ' disabled'}${looks ? ` class="${looks}"` : ''}${day === today ? ' aria-current="date"' : ''}${i ? '' : ` style="grid-column-start:${lead + 1}"`} aria-label="${label}">${i + 1}${tucked ? '<svg viewBox="0 0 12 10" aria-hidden="true"><path d="M1.5 5.5L4.5 8.5L10.5 1.5"/></svg>' : ''}</button>`;
  }).join('');
  return `<div class="calendar"><h2>Calendar</h2>
    <div class="cal-month">${turn(-1, month <= first.slice(0, 7))}<b>${monthName(month)}</b>${turn(1, month >= today.slice(0, 7))}</div>
    <div class="cal-week" aria-hidden="true">${['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => `<span>${d}</span>`).join('')}</div>
    <div class="cal-days" role="group" aria-label="Daily quilts, ${monthName(month)}">${cells}</div>
    <div class="cal-streaks"><p>Current streak <b>${days(streak)}</b></p><p>Longest streak <b>${days(longest)}</b></p></div>
    <h3>Quilts finished</h3>
    <ul>${stats.map(s => `<li><b>${s.name}</b><span>${s.solved} done</span><span>${s.best ? `Best ${clock(s.best)}` : 'No best yet'}</span></li>`).join('')}</ul></div>`;
}
