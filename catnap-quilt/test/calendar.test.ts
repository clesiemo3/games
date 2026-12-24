import test from 'node:test';
import assert from 'node:assert/strict';
import { calendarHtml, longestStreak, shiftMonth, daysIn, dayForCode } from '../src/calendar.ts';

const codeFor = (day: string) => 'C' + day.replaceAll('-', '').slice(3);
const base = { month: '2026-12', today: '2026-12-24', first: '2026-12-01', done: [] as string[], codeFor, stats: [{ name: 'Doze', solved: 3, best: 65.7 }, { name: 'Nap', solved: 0 }], streak: 1, longest: 4 };
const html = (more: Partial<typeof base> = {}) => calendarHtml({ ...base, ...more });
const turns = (h: string) => h.match(/<button[^>]*data-do="month"[^>]*>/g)!;
const cells = (h: string) => h.split('class="cal-days"')[1].match(/<button.*?<\/button>/g)!;
const cell = (h: string, label: string) => cells(h).find(c => c.includes(`aria-label="${label}`))!;

test('month edges and future days', () => {
  const h = html(), all = cells(h);
  assert.equal(all.length, 31);
  assert.match(all[0], /grid-column-start:3"/); // 1 December 2026 is a Tuesday
  assert.equal(all.filter(c => c.includes('data-code')).length, 24);
  assert.match(all[23], /data-code="C61224".*class="today".*aria-current="date"/);
  assert.match(all[24], / disabled.*December 25, 2026, not available/);
  assert.match(html({ first: '2026-12-10' }), /disabled[^>]*December 9, 2026, not available/);
});
test('month buttons stop at the first day and today', () => {
  assert.ok(turns(html()).every(b => b.includes(' disabled')));
  const [back, on] = turns(html({ month: '2027-01', today: '2027-02-03' }));
  assert.match(back, /data-month="2026-12"/); assert.doesNotMatch(back, / disabled/);
  assert.match(on, /data-month="2027-02"/); assert.doesNotMatch(on, / disabled/);
  assert.match(turns(html({ month: '2027-02', today: '2027-02-03' }))[1], / disabled/);
});
test('leap years and year change', () => {
  assert.equal(daysIn('2028-02'), 29); assert.equal(daysIn('2027-02'), 28);
  assert.equal(shiftMonth('2026-12', 1), '2027-01'); assert.equal(shiftMonth('2027-01', -1), '2026-12');
  const all = cells(html({ month: '2028-02', today: '2028-03-01' }));
  assert.equal(all.length, 29);
  assert.match(all[0], /grid-column-start:3"/);
  assert.match(all[28], /data-code.*Tuesday, February 29, 2028, not finished/);
});
test('finished days have a tick and say so', () => {
  const h = html({ done: ['2026-12-05', '2026-12-30'] });
  assert.match(cell(h, 'Saturday, December 5, 2026, finished'), /class="finished".*<svg/);
  assert.doesNotMatch(cell(h, 'Sunday, December 6, 2026, not finished'), /<svg/);
  assert.match(cell(h, 'Wednesday, December 30, 2026, not available'), / disabled/);
});
test('longest streak', () => {
  assert.equal(longestStreak([]), 0);
  assert.equal(longestStreak(['2026-12-05']), 1);
  assert.equal(longestStreak(['2027-01-01', '2026-12-30', '2026-12-31', '2026-12-31', '2027-01-03']), 3);
  assert.equal(longestStreak(['2028-02-28', '2028-02-29', '2028-03-01']), 3);
  assert.equal(longestStreak(['2027-02-28', '2027-03-01']), 2);
  assert.equal(longestStreak(['2027-03-13', '2027-03-14', '2027-03-15', '2027-11-06', '2027-11-07', '2027-11-08', '2027-11-09']), 4);
});
test('numbers and finding a day from its code', () => {
  assert.match(html(), /Current streak <b>1 day<.*Longest streak <b>4 days</);
  assert.match(html(), /Doze<\/b><span>3 done<\/span><span>Best 1:05</);
  assert.match(html(), /Nap<\/b><span>0 done<\/span><span>No best yet</);
  assert.equal(dayForCode(codeFor('2026-12-31'), '2026-12-01', '2027-01-02', codeFor), '2026-12-31');
  assert.equal(dayForCode('A00000', '2026-12-01', '2027-01-02', codeFor), null);
});
