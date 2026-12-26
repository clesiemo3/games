// Everything the game says.
import type { Rules } from './logic.ts';
export type News = 'light' | 'odd' | 'plants' | 'books' | 'curtain' | 'static' | 'deep' | 'walls' | 'shape' | 'wake' | 'walk' | 'list';
/** One new thing at a time, each in one line. */
export const NEWS: Record<News, [title: string, line: string]> = {
  light: ['Sunny squares', 'Lay a cat in the sun, then fill that whole row or column to warm it.'],
  odd: ['Longer cats', 'It is getting warm, and warm cats stretch out.'],
  plants: ['Plants on the sill', 'A plant takes up a square until a full line goes through it.'],
  books: ['A pile of books', 'Two books, so it takes two lines. One line clears one book.'],
  curtain: ['The curtain', 'Under it, a full column wakes nobody. Rows still work.'],
  static: ['Triscuit is full of static', 'She will not lie down right beside another cat. After that, anybody may join her.'],
  deep: ['Toby sleeps deeply', 'The first full line only makes him turn over. The second one gets him up.'],
  walls: ['Something in the way', 'Nobody can lie on wood. A row or column through it only needs its squares of glass.'],
  shape: ['An odd window', 'Rows and columns are as long as the glass is. Short ones fill up quickly.'],
  wake: ['Breakfast is ready', 'Get every cat with a bowl up. The others may sleep on.'],
  walk: ['The light moves', 'After every cat it goes one square on, the way the arrow points. At the frame it turns back.'],
  list: ['The guest list', 'These are all the cats there are. Whoever comes next stands above the tray.'],
};
/** What is in a window, in the order it is explained. */
export const inside = (r: Rules): News[] => ([['odd', r.odd >= 0.25], ['plants', r.plants > 0], ['books', r.books > 0], ['curtain', r.curtain], ['static', r.static > 0], ['deep', r.deep > 0]] as [News, boolean][]).filter(x => x[1]).map(x => x[0]);
export const clock = (hour: number) => { const h = (hour + 7) % 24; return `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`; };
export const HOURS = ['The sun is up. Attendance is good.', 'Breakfast has been had, and denied.', 'Somebody has watered the plants. This changes everything.', 'Coffee time. Not for cats. They were told.', 'Noon rounds up everybody who was somewhere else.', 'The light is strong. Somebody has drawn a curtain.', 'A quiet hour. Lene supervises it.', 'The light goes round the corner. The cats go with it.', 'The bird is back. Nobody gets up.', 'The day is getting on. Toby is not.', 'Supper has been discussed.', 'The moon is up. The seats are still taken.', 'Everybody else is in bed. This is a bed.', 'Very late. Cassian is just getting started.', 'The sill has never been this warm at this hour.'];
export const ONE = ['Up they get.', 'A good stretch.', 'Off to see about lunch.', 'Room for the next ones.', 'Seat taken, seat given.'];
export const MANY = ['', '', 'Two at once!', 'Three at once!', 'Four at once!', 'The whole household!'];
/** Says what to do, until the player has done it a few times. The number left then stands beside the name. */
export const goalLong: Record<string, string> = { light: 'Fill a row or column through the sun', tidy: 'Fill a row or column through each thing', cats: 'Fill rows and columns to get cats up', wake: 'Fill a row or column through each bowl' };
export const goalText = (what: string, n: number, left = n) => what === 'light' ? `${left} sunny ${left === 1 ? 'square' : 'squares'} to warm` : what === 'tidy' ? `${left} ${left === 1 ? 'thing' : 'things'} to clear` : what === 'cats' ? `${left} more ${left === 1 ? 'cat' : 'cats'} to get up` : what === 'wake' ? `${left} ${left === 1 ? 'bowl' : 'bowls'} waiting` : `Two lines at once${n > 1 ? `, ${left} more ${left === 1 ? 'time' : 'times'}` : ''}`;
export const goalHow = (what: string, n: number) => what === 'light' ? 'Lay cats in the sun, and fill each sunny row or column.' : what === 'tidy' ? 'Clear every plant and book: fill a row or column through it.' : what === 'cats' ? `Fill rows and columns until ${n} cats got up.` : what === 'wake' ? 'Get every cat with a bowl up: fill a row or column through each.' : n > 1 ? `Fill two lines with one cat, ${n} times.` : 'Fill two lines with one cat.';
export const ROOMS = ['Downstairs', 'On the way up', 'The green sill', 'Shelves', 'Curtains', 'Winter air', 'Slow mornings', 'Under the roof', 'Old beams', 'Odd windows', 'Breakfast', 'Moving light', 'By invitation', 'Corner rooms', 'Dinner parties', 'Last light'];
/** The guest list ran out before the goal was reached. */
export const NOBODY = ['That was everybody on the list.', 'No more guests. They have all been seated.'];
export const FULL = ['No room for the next one. It happens on sunny days.', 'Full house. They look very pleased about it.', 'Everybody is comfortable. That is the trouble.'];
