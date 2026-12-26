// Achievements. The page at /games/achievements/ reads this too, from the raw save, so only plain data may be imported here.
import type { FeatList } from '../../shared/feats.ts';
import { CHAPTERS } from './story.ts';
import { CHAINS, TOOLS, ORDERED, top } from './items.ts';
type Raw = { state?: { done?: string[]; seen?: string[]; served?: number; stitches?: number } | null };
const chapter = (n: number) => (s: Raw) => CHAPTERS[n].tasks.every(t => s.state!.done!.includes(t.id));
export const GUIDE = [...ORDERED, ...TOOLS].flatMap(k => CHAINS[k].steps.map((_, i) => k + (i + 1)));
export const PAGES = [...ORDERED, ...TOOLS].reduce((t, k) => t + top(k), 0);
/** How many merges in a row, and how many plants at once. */
export const RUN = 20, GROW = 3;
export const FEATS: FeatList = {
  game: 'thimble-and-tome', title: 'Thimble & Tome', key: 'thimble-and-tome-1',
  list: [
    { id: 'curtain', name: 'You came about the curtain', how: 'Help your first visitor.', points: 5, when: s => s.state.served >= 1 },
    { id: 'desk', name: 'Open for Business', how: 'Finish The Front Desk.', points: 10, when: chapter(0) },
    { id: 'door', name: 'Behind the Door', how: 'Finish Behind the Wallpaper.', points: 15, when: chapter(1) },
    { id: 'nook', name: 'One Minute, One Hour', how: 'Finish The Reading Nook.', points: 20, when: chapter(2) },
    { id: 'stacks', name: 'Crab Books on the Right', how: 'Finish The Long Stacks.', points: 25, when: chapter(3) },
    { id: 'opening', name: 'Never a Quarrel', how: 'Hang the finished sampler on Opening Day.', points: 40, when: chapter(4) },
    { id: 'shore', name: 'Still Ticking', how: 'Finish The Far Shore.', points: 20, when: chapter(5) },
    { id: 'garden', name: 'Only Passing', how: 'Finish The Glass Garden.', points: 20, when: chapter(6) },
    { id: 'bindery', name: 'Straight Edges', how: 'Finish The Bindery.', points: 25, when: chapter(7) },
    { id: 'signal', name: 'Not One Person, a Gang', how: 'Finish The Signal Room.', points: 25, when: chapter(8) },
    { id: 'supper', name: 'I Thought It Was Only Me', how: 'Finish Supper for Everybody.', points: 30, when: chapter(9) },
    { id: 'kettle', name: 'Kettle Is On', how: 'Light the lamp at the top of the Lamp House.', points: 75, when: chapter(10) },
    { id: 'guide', name: 'Every Page of the Guide', how: 'Make every item in the item guide at least once.', points: 40, count: s => [GUIDE.filter(k => s.state.seen.includes(k)).length, GUIDE.length] },
    { id: 'sampler', name: 'A Longer Sampler', how: 'Finish five pictures on the long sampler, after the story.', points: 15, count: s => [Math.floor(s.state.stitches / 3), 5] },
    { id: 'three', name: 'All Three at Once', how: 'Have everything ready for all three visitors at the same time.', points: 30, special: true },
    { id: 'binding', name: 'Fine Binding', how: 'Make a pattern album or better straight from the book press.', points: 30, special: true },
    { id: 'grow', name: 'Good Company', how: 'Make three young plants grow with a single merge.', points: 20, special: true },
    { id: 'kept', name: 'Waste Not', how: 'Get through a chapter in the Lamp House without putting anything back.', points: 25, special: true },
    { id: 'run', name: 'Quick Fingers', how: 'Merge twenty times in a row, doing nothing else in between.', points: 15, special: true },
    { id: 'crab', name: 'One Has a Crab', how: 'Juno hung up ninety flags for Opening Day. Find the one with the crab.', points: 10, special: true, secret: true },
    { id: 'lene', name: 'Best Seat in Both Houses', how: 'Stroke Lene in the library and in the Lamp House.', points: 5, special: true, secret: true },
  ],
};
