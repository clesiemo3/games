// Every item in the game: its chain, its names and where it comes from. No drawing here.
export type Chain = 'thread' | 'button' | 'notion' | 'fabric' | 'floss' | 'book' | 'ink' | 'letter' | 'wool' | 'bloom' | 'bound' | 'light';
export type Kind = Chain | 'basket' | 'cart' | 'flossbox' | 'parcel' | 'wheel' | 'trug' | 'press' | 'lampbox' | 'needle';
/** An item is a kind and a step in its chain, counted from 1. `c`: things left in a parcel. `f` and `b`: the step of the cloth or the pages waiting in the book press. */
export type Item = { k: Kind; n: number; i: number; c?: number; f?: number; b?: number };

export const CHAINS: Record<Kind, { title: string; steps: string[] }> = {
  thread: { title: 'Thread', steps: ['Snip of thread', 'Wound card', 'Spool', 'Three spools', 'Thread box', 'Thread rack', 'Rainbow cabinet'] },
  button: { title: 'Buttons', steps: ['Button', 'Button pair', 'Button card', 'Jar of buttons', 'Big button jar', 'Button drawers'] },
  notion: { title: 'Notions', steps: ['Pin', 'Pincushion', 'Scissors', 'Sewing tin', 'Sewing machine', 'Grand sewing machine'] },
  fabric: { title: 'Fabric', steps: ['Scrap', 'Folded square', 'Fabric stack', 'Bolt of cloth', 'Cushion', 'Sunday dress', 'Patchwork quilt'] },
  floss: { title: 'Cross stitch', steps: ['Skein of floss', 'Two skeins', 'Floss card', 'Cloth and needle', 'Hoop, just begun', 'Heart hoop', 'Flower hoop', 'Framed sampler'] },
  book: { title: 'Books', steps: ['Loose page', 'Sheaf of pages', 'Booklet', 'Book', 'Pair of books', 'Stack of books', 'Full shelf', 'Grand bookcase'] },
  ink: { title: 'Writing', steps: ['Pencil stub', 'Fountain pen', 'Ink pot and quill', 'Writing box', 'Typewriter', 'Grand typewriter'] },
  letter: { title: 'Letters', steps: ['Note', 'Postcard', 'Sealed letter', 'Bundle of letters', 'Post box', 'Mail satchel'] },
  wool: { title: 'Wool', steps: ['Tuft of wool', 'Ball of wool', 'Basket of wool', 'Mitten', 'Bobble hat', 'Knitted jumper', 'Woollen blanket'] },
  bloom: { title: 'Garden', steps: ['Seed packet', 'Seedling', 'Herb pot', 'Tulip pot', 'Posy', 'Window box', 'Little lemon tree'] },
  bound: { title: 'Bound books', steps: ['Stitched booklet', 'Cloth notebook', 'Clothbound book', 'Pattern album', 'Boxed set', 'Great Pattern Book'] },
  light: { title: 'Lights', steps: ['Box of matches', 'Candle stub', 'Candlestick', 'Jar lantern', 'Storm lantern', 'Stained glass lamp', 'Harbour lamp'] },
  basket: { title: 'Sewing basket', steps: ['Sewing basket', 'Full sewing basket', 'Grand sewing basket'] },
  cart: { title: 'Book cart', steps: ['Book cart', 'Full book cart', 'Grand book cart'] },
  flossbox: { title: 'Floss box', steps: ['Floss box', 'Full floss box', 'Grand floss box'] },
  wheel: { title: 'Spinning wheel', steps: ['Spinning wheel', 'Fine spinning wheel', 'Grand spinning wheel'] },
  trug: { title: 'Garden trug', steps: ['Garden trug', 'Full garden trug', 'Grand garden trug'] },
  lampbox: { title: 'Lamp chest', steps: ['Lamp chest', 'Full lamp chest', 'Grand lamp chest'] },
  press: { title: 'Book press', steps: ['Book press'] },
  parcel: { title: 'Parcel', steps: ['Surprise parcel'] },
  needle: { title: 'Golden needle', steps: ['Golden needle'] },
};
export const ORDERED: Chain[] = ['thread', 'button', 'notion', 'fabric', 'floss', 'book', 'ink', 'letter', 'wool', 'bloom', 'bound', 'light'];
export const TOOLS: Kind[] = ['basket', 'cart', 'flossbox', 'wheel', 'trug', 'press', 'lampbox'];

/** What a tool can produce, and how strong it is (1 to 3). Null for ordinary items. */
export function tool(it: { k: Kind; n: number }): { drops: [Chain, number][]; power: number } | null {
  switch (it.k) {
    case 'basket': return { drops: [['thread', 48], ['button', 32], ['notion', 20]], power: it.n };
    case 'cart': return { drops: [['book', 72], ['ink', 28]], power: it.n };
    case 'flossbox': return { drops: [['floss', 100]], power: it.n };
    case 'wheel': return { drops: [['wool', 100]], power: it.n };
    case 'trug': return { drops: [['bloom', 100]], power: it.n };
    case 'lampbox': return { drops: [['light', 100]], power: it.n };
    case 'press': return { drops: [['bound', 100]], power: 1 }; // makes nothing by itself: see `feeds` in rules.ts
    case 'notion': return it.n >= 5 ? { drops: [['fabric', 100]], power: it.n - 4 } : null;
    case 'ink': return it.n >= 5 ? { drops: [['letter', 100]], power: it.n - 4 } : null;
    case 'parcel': return { drops: [], power: 1 };
    default: return null;
  }
}
export const SOURCE: Record<Chain, string> = {
  thread: 'the sewing basket', button: 'the sewing basket', notion: 'the sewing basket', floss: 'the floss box',
  book: 'the book cart', ink: 'the book cart', fabric: 'a sewing machine', letter: 'a typewriter',
  wool: 'the spinning wheel', bloom: 'the garden trug', bound: 'the book press', light: 'the lamp chest',
};
export const top = (k: Kind) => CHAINS[k].steps.length;
export const nameOf = (it: { k: Kind; n: number }) => CHAINS[it.k].steps[it.n - 1];
/** How many first-step items it takes to make one of these. A bound book needs cloth and pages one step above its own. */
export const units = (n: number, k?: Chain) => 2 ** (n - 1) * (k === 'bound' ? 4 : 1);
/** The highest step anyone may ask for: tools are never given away. */
export const askable = (k: Chain) => (k === 'notion' || k === 'ink' ? 4 : top(k));
