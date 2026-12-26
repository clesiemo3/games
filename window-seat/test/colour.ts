const part = (h: string, i: number) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const light = (h: string) => 0.2126 * part(h, 1) + 0.7152 * part(h, 3) + 0.0722 * part(h, 5);
/** How far apart two colours are in brightness, 1 to 21. */
export const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
