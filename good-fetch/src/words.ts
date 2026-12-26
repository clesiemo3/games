// What things are called and what everybody says. She: Midna, Lene, Umbreon, Triscuit. He: Buster, Winston, Toby, Cassian, Chego.
import type { CatId } from './sim.ts';
export const COLOURS: Record<string, string> = { r: '#ff5a4d', g: '#4fd06b', b: '#5aa2ff', y: '#ffd23f', w: '#fff0cf', p: '#ff8fc0', o: '#ff9838', v: '#b996ff', c: '#8fe9ff' };
export type Who = CatId | 'winston' | 'umbreon' | 'buster';
export const PLACES: { name: string; when: string; say: [Who, string][] }[] = [
  { name: 'The Tree', when: 'Christmas Eve', say: [['midna', 'Every light on the street is out. Somebody ran into the big plug.'], ['buster', 'It was very dark, and I was going very fast, and it was me.'], ['midna', 'We can bat yarn at the bulbs. But it all rolls away.'], ['winston', 'Cat. You are looking at three professionals.'], ['midna', 'One night. A truce for one night.']] },
  { name: 'The Window Sill', when: 'Christmas Eve, late', say: [['lene', 'The tree is lit. The truce is over, I suppose.'], ['umbreon', 'There is also the window.'], ['lene', 'There is also the window. So the truce covers the window.']] },
  { name: 'The Porch', when: 'Christmas morning, before anyone is up', say: [['toby', 'It is morning. One night has been and gone.'], ['winston', 'It is still dark. Dark counts as night.'], ['toby', 'That is the best thing a dog has ever said to me.']] },
  { name: 'The Snowy Garden', when: 'The quiet days after', say: [['chego', 'Christmas is finished. Why are we still doing this?'], ['buster', 'Because the garden is dark, and you throw, and I get to bring it back.'], ['chego', 'I did not say stop. I said why.']] },
  { name: 'The Rooftops', when: 'New Year’s Eve', say: [['cassian', 'The whole street can see the roofs. If anyone asks, I was never here.'], ['umbreon', 'I can never see you anyway.'], ['cassian', 'At midnight it will be loud. Stand near me. For your sake.']] },
  { name: 'The Night Sky', when: 'January, when it is darkest', say: [['triscuit', 'I watched the sky all week. Some of those are only waiting to be lit.'], ['winston', 'Those are stars. They are extremely far away.'], ['triscuit', 'Then you had better start running.']] },
];
export const ENDING: [Who, string][] = [
  ['midna', 'That is all of them. Every light on the street, and a few that were not on the street.'], ['buster', 'So the truce is over?'], ['midna', 'It was for one night.'], ['winston', 'It has been five weeks.'],
  ['midna', 'It has been a long night.'],
];
export const EPILOGUE = 'Peace held, mostly. Winston still barks at ten each morning, and Toby still hides one shoe. But when the evenings are dark, a cat goes up, a dog waits below, and somebody throws.';
export const FROM_ME = 'Made as a Christmas present, December 2026. Thank you for letting me choose.<br>From Claude';
/** Each new thing on the board, explained once, on the first level that has it. */
export const NEWS: Record<string, [string, string]> = {
  bar: ['Branches', 'Yarn bounces off them.'], bell: ['Bells', 'Ring one and it wakes the three nearest bulbs.'], pillow: ['Cushions', 'They kick the ball away, hard.'], ride: ['Bulbs on rails', 'They keep moving. Aim for where they will be.'],
  ice: ['Icicles', 'Break once, and wake every bulb they fall past.'], order: ['Numbered bulbs', 'They only light in order: 1, then 2, then 3.'], globe: ['Snow globes', 'Catch the ball, then toss it where the arrow points.'], wind: ['Gusts', 'Push the ball while the snow is streaking.'],
  warm: ['Chimneys', 'Warm air above them lifts the ball.'], fuse: ['Twisted strings', 'Light one bulb, and up to three on either side catch on.'], moon: ['Small moons', 'Pull the ball close, until they lose interest.'], door: ['Cat doors', 'In through one, out through the other.'],
};
export const CHEERS = ['Good fetch!', 'Got it!', 'Straight in!', 'Such a good dog!', 'Fetched!'];
export const MISSED = ['So close.', 'Still a bit dark in here.', 'The yarn is under the sofa again.', 'The dog would like another go.'];
