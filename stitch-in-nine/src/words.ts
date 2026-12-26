// What is said. Titles of pictures are in pictures.ts.
export const LESSON: { line: number; cells: number[]; tool: 1 | 2; say: string }[] = [
  { line: 1, cells: [5, 6, 7, 8, 9], tool: 1, say: 'A number says how many stitches sit side by side. This row says <b>5</b> and is 5 wide, so all of it. Drag along the green squares.' },
  { line: 2, cells: [10, 11, 12, 13, 14], tool: 1, say: 'The next row says <b>5</b> too. You know what to do.' },
  { line: 3, cells: [17], tool: 1, say: 'First trick. This row says <b>3</b>. Push the 3 all the way left, then all the way right: the middle square is in it <b>both times</b>. Stitch that one.' },
  { line: 5, cells: [0, 15, 20], tool: 2, say: 'Second trick. This column says <b>2</b> and has its 2, so the rest is empty. <b>Mark empty</b> is chosen for you, so the needle is now a pencil: mark the rest.' },
  { line: 9, cells: [4, 19, 24], tool: 2, say: 'The same on the other side. Marks are only notes for yourself.' },
  { line: 3, cells: [16, 18], tool: 1, say: 'Now look at the <b>3</b> again. There are only three squares left for it.' },
  { line: 0, cells: [1, 3], tool: 1, say: '<b>1 1</b> means two groups, with a gap between them. In three squares that fits only one way.' },
  { line: 7, cells: [22], tool: 1, say: 'The top row has both its stitches, so the middle column finds its fourth down here. Last one.' },
];
export const DONE: Record<string, string> = {
  scraps: 'Nothing went to waste. The mouse is still at large.', cats: 'All six held still. Nobody will believe you.', dogs: 'Three good dogs, one missing roast.', house: 'It turns out the vacuum was only shy.', toys: 'The lid is closed. Something in there is still waving.',
  library: 'Odile has looked at it for a long time, and nodded.', winter: 'It can snow as much as it likes now.', dungeon: 'You came back up. The step sends its regards.', deep: 'Even the dragon asked where you got the pattern.',
};
export const LAST = ['The wall is full', 'Nine samplers, and not one thread left over, apart from the ones Midna took. A stitch in time saves nine, they say. You did all nine, and nobody was timing you.', 'There is still a new square every day, and any picture can be stitched again.'];
export const CHEERS = ['Tied off.', 'Snip.', 'Not a loose thread.', 'Neat on the back, too.', 'That will hold.', 'Pressed and done.'];
