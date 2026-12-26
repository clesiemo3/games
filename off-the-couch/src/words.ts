// Everything said, and the look of each room. Plain data, no page.
export type Room = { name: string; line: string; seat: string; seam: string; rim: string; floor: string; plank: string };
export const PER = 15;
export const ROOMS: Room[] = [
  { name: 'The living room', line: 'You only wanted to sit down for a minute.', seat: '#7fa6d6', seam: '#658cbd', rim: '#476a9a', floor: '#8c5f48', plank: '#7c523d' },
  { name: 'The sun porch', line: 'A couch with arms, a back, and a few ways round them.', seat: '#efb984', seam: '#d79c66', rim: '#b5683f', floor: '#5f8a72', plank: '#547c66' },
  { name: 'The study', line: 'High sides all round. One way out, and everybody knows it.', seat: '#93bd92', seam: '#78a378', rim: '#4b7a55', floor: '#6a4a5e', plank: '#5d4053' },
  { name: 'The bedroom', line: 'Shh. Some of them are really asleep.', seat: '#c3addf', seam: '#a68fc6', rim: '#7a62a3', floor: '#4b5a80', plank: '#424f72' },
  { name: 'The den', line: 'The dogs were told not to. They are on it anyway.', seat: '#e6a3a3', seam: '#cc8484', rim: '#a4545a', floor: '#4f6b6e', plank: '#456062' },
  { name: 'The attic', line: 'An old couch, a cold evening, and kittens who cannot sit still.', seat: '#dcc67c', seam: '#c0a85f', rim: '#8a7338', floor: '#584a6b', plank: '#4d405f' },
];
export type New = 'walk' | 'gaps' | 'turn' | 'nap' | 'dog' | 'kit';
export const NEWS: Record<New, [string, string]> = {
  walk: ['Off the couch, please', 'A cat walks the way its yellow arrow points, if the way is clear. Three alike on the cushions go to dinner.'],
  gaps: ['Mind the arms', 'This couch has a back and arms. A cat can only leave where there is a gap with a mat, so look who lines up with one.'],
  turn: ['Follow the wall', 'A cat that comes to the wall turns, and follows the stitched arrows to the door. Anybody lying along the wall is in the way.'],
  nap: ['Fast asleep', 'A cat with a Z stays put until somebody touching it leaves. Then it is wide awake.'],
  dog: ['Dog on the couch', 'A dog lies there until enough cats have left. The number says how many more.'],
  kit: ['A kitten!', 'Kittens cannot sit still. Each time another cat leaves, a kitten turns a quarter to the right. Wait for the right moment.'],
};
export const EMPTY = ['Empty. Quick, sit down!', 'The couch is yours. For now.', 'You could sit there. In theory.', 'A whole couch, and only a little fur.', 'Somebody is already looking at it again.', 'Still warm. Lucky you.', 'All off. Nobody even hissed.', 'Peace, and a great many crumbs.'];
export const DINNER = ['Dinner!', 'Gravy night.', 'Three bowls, no waiting.', 'Off they go.', 'The good tin.', 'Somebody said tuna.'];
export const ENDING = 'Ninety couches, and at last you sit down. It is quiet. Then something warm lands on your lap, turns round twice, and goes to sleep. You did not really want to get up again anyway.';
