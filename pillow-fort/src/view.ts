// The game is always wide. A page cannot turn a phone, so when a touch screen is held upright the whole stage is drawn a quarter turned (clockwise),
// and it reads right once the player turns the phone to the left, whether the phone's own rotation is locked or not.
export type View = { turned: boolean; /** The window. */ iw: number; ih: number; /** The stage, as the player sees it. */ w: number; h: number; /** Space above the stage, on a narrow laptop window. */ top: number };
export function viewOf(iw: number, ih: number, touch: boolean): View {
  if (touch && ih > iw) return { turned: true, iw, ih, w: ih, h: iw, top: 0 };
  const h = Math.min(ih, Math.max(300, Math.round(iw * 0.64))); // never turned on a laptop: a narrow window gets a smaller room
  return { turned: false, iw, ih, w: iw, h, top: Math.round((ih - h) / 2) };
}
/** From a finger on the glass to the stage, and back. */
export const toStage = (v: View, x: number, y: number) => v.turned ? { x: y, y: v.iw - x } : { x, y: y - v.top };
export const toGlass = (v: View, x: number, y: number) => v.turned ? { x: v.iw - y, y: x } : { x, y: y + v.top };
