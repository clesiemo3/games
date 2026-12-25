// Every item in the game: its chain, its names and where it comes from. No drawing here.
export type Chain = 'thread' | 'button' | 'notion' | 'fabric' | 'floss' | 'book' | 'ink' | 'letter';
export type Kind = Chain | 'basket' | 'cart' | 'flossbox' | 'parcel';
/** An item is a kind and a step in its chain, counted from 1. */
export type Item = { k: Kind; n: number; i: number; c?: number };

export const CHAINS: Record<Kind, { title: string; steps: string[] }> = {
  thread: { title: 'Thread', steps: ['Snip of thread', 'Wound card', 'Spool', 'Three spools', 'Thread box', 'Thread rack', 'Rainbow cabinet'] },
  button: { title: 'Buttons', steps: ['Button', 'Button pair', 'Button card', 'Jar of buttons', 'Big button jar', 'Button drawers'] },
  notion: { title: 'Notions', steps: ['Pin', 'Pincushion', 'Scissors', 'Sewing tin', 'Sewing machine', 'Grand sewing machine'] },
  fabric: { title: 'Fabric', steps: ['Scrap', 'Folded square', 'Fabric stack', 'Bolt of cloth', 'Cushion', 'Sunday dress', 'Patchwork quilt'] },
  floss: { title: 'Cross stitch', steps: ['Skein of floss', 'Two skeins', 'Floss card', 'Cloth and needle', 'Hoop, just begun', 'Heart hoop', 'Flower hoop', 'Framed sampler'] },
  book: { title: 'Books', steps: ['Loose page', 'Sheaf of pages', 'Booklet', 'Book', 'Pair of books', 'Stack of books', 'Full shelf', 'Grand bookcase'] },
  ink: { title: 'Writing', steps: ['Pencil stub', 'Fountain pen', 'Ink pot and quill', 'Writing box', 'Typewriter', 'Grand typewriter'] },
  letter: { title: 'Letters', steps: ['Note', 'Postcard', 'Sealed letter', 'Bundle of letters', 'Post box', 'Mail satchel'] },
  basket: { title: 'Sewing basket', steps: ['Sewing basket', 'Full sewing basket', 'Grand sewing basket'] },
  cart: { title: 'Book cart', steps: ['Book cart', 'Full book cart', 'Grand book cart'] },
  flossbox: { title: 'Floss box', steps: ['Floss box', 'Full floss box', 'Grand floss box'] },
  parcel: { title: 'Parcel', steps: ['Surprise parcel'] },
};
export const ORDERED: Chain[] = ['thread', 'button', 'notion', 'fabric', 'floss', 'book', 'ink', 'letter'];
export const TOOLS: Kind[] = ['basket', 'cart', 'flossbox'];

/** What a tool can produce, and how strong it is (1 to 3). Null for ordinary items. */
export function tool(it: { k: Kind; n: number }): { drops: [Chain, number][]; power: number } | null {
  switch (it.k) {
    case 'basket': return { drops: [['thread', 48], ['button', 32], ['notion', 20]], power: it.n };
    case 'cart': return { drops: [['book', 72], ['ink', 28]], power: it.n };
    case 'flossbox': return { drops: [['floss', 100]], power: it.n };
    case 'notion': return it.n >= 5 ? { drops: [['fabric', 100]], power: it.n - 4 } : null;
    case 'ink': return it.n >= 5 ? { drops: [['letter', 100]], power: it.n - 4 } : null;
    case 'parcel': return { drops: [], power: 1 };
    default: return null;
  }
}
export const SOURCE: Record<Chain, string> = {
  thread: 'the sewing basket', button: 'the sewing basket', notion: 'the sewing basket', floss: 'the floss box',
  book: 'the book cart', ink: 'the book cart', fabric: 'a sewing machine', letter: 'a typewriter',
};
export const top = (k: Kind) => CHAINS[k].steps.length;
export const nameOf = (it: { k: Kind; n: number }) => CHAINS[it.k].steps[it.n - 1];
/** How many first-step items it takes to make one of these. */
export const units = (n: number) => 2 ** (n - 1);
/** The highest step anyone may ask for: tools are never given away. */
export const askable = (k: Chain) => (k === 'notion' || k === 'ink' ? 4 : top(k));
