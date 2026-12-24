/** Same order as COATS in art.ts. `at` is how many finished quilts open the page. */
export const ALBUM: { name: string; words: string; at: number }[] = [
  { name: 'Midna', words: 'A brown tabby whose tongue is always slightly out. The tip stays on display even in the deepest sleep.', at: 0 },
  { name: 'Lene', words: 'A calico in a black mask, like a very sleepy burglar. The only thing ever taken is a nap.', at: 0 },
  { name: 'Toby', words: 'Orange and white, with a distinguished orange moustache. It stays perfectly groomed through every nap.', at: 0 },
  { name: 'Cassian', words: 'Long black fluff with one tan tuft. Curled up asleep, easily mistaken for a very good cushion.', at: 0 },
  { name: 'Chego', words: 'A golden tabby with a white blaze and a tongue that never quite made it back inside. Sleeps the same way.', at: 0 },
  { name: 'Triscuit', words: 'A striped coat over a very smart white shirt. Always dressed for dinner, usually asleep before it.', at: 0 },
  { name: 'Bobbinet', words: 'A grey tabby who helps with the sewing by sitting on it. No seam has ever escaped.', at: 2 },
  { name: 'Blotlet', words: 'White, with one black patch where the ink must have tipped over. Denies ever owning a pen.', at: 5 },
  { name: 'Drizzlet', words: 'Blue-grey, like a rainy Sunday with nowhere to be. The forecast is naps, clearing by supper.', at: 10 },
  { name: 'Marmalette', words: 'Pale ginger stripes, spread thinly over the sunniest square. Moves only when the sun does.', at: 20 },
];

/** Names whose pages opened as the count of finished quilts went from `before` to `after`. */
export function newlyUnlocked(before: number, after: number): string[] {
  return ALBUM.filter(c => c.at > before && c.at <= after).map(c => c.name);
}

/** Same order as DOGS in art.ts. */
export const VILLAINS = [
  'A Scottish terrier with a serious beard and an even more serious plan: your spot.',
  'A black lab in a gold collar. Lies down in the exact middle of everything.',
  'A black lab in a blue collar. Insists the quilt was already like that.',
];
