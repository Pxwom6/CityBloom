/**
 * How tall the tray under the building is on a screen held upright. Two rows of pieces wherever the building still
 * has a view about as wide as it is high; pulled up by its grip, as many as leave the building a window to be seen in.
 * On a screen too low for either, one row.
 */

/** The heights it is made of, for text at its usual size (px). */
const TABS = 44;
const PAD = 8;
const GAP = 6;
/** A card for a piece: its picture and two lines of words. The least, and with room to spare. */
const CARD = { least: 82, most: 108 };
const ONE = 179;

export interface Screen {
  w: number;
  h: number;
  /** What the buttons over the building take, and the bar under it. */
  top: number;
  bar: number;
  /** What a home bar takes of the tray. */
  foot: number;
  /** The interface's size, 1 as designed. */
  scale: number;
}

const rowsHigh = (n: number, card: number) => TABS + PAD + n * card + (n - 1) * GAP;

export interface TrayRoom {
  /** As it stands, and pulled up: px, the home bar's part in it. */
  low: number;
  high: number;
}

export function trayRoom(s: Screen): TrayRoom {
  const of = (px: number) => px * s.scale + s.foot;
  const free = s.h - s.top - s.bar;
  const beside = free - s.w * 0.78;
  const low =
    beside >= of(rowsHigh(2, CARD.least))
      ? Math.min(beside, of(rowsHigh(2, CARD.most)))
      : Math.min(of(ONE), free * 0.5);
  const high = Math.max(low, Math.min(free - Math.max(150, s.h * 0.3), of(rowsHigh(4, CARD.most))));
  return { low: Math.round(low), high: Math.round(high) };
}

/** The rows of cards in a tray this high. */
export const rowsIn = (px: number, s: Pick<Screen, 'foot' | 'scale'>): number =>
  Math.max(1, Math.floor(((px - s.foot) / s.scale - TABS - PAD + GAP) / (CARD.least + GAP) + 1e-6));

/** How wide a card is, so that the last one on the screen is cut: there are more that way. */
export function cardWide(w: number, scale: number): number {
  const [row, least] = [w - PAD, 77 * scale + GAP];
  const n = Math.max(2, Math.floor(row / least - 0.4));
  return Math.floor(row / (n + 0.4) - GAP);
}

/** What a card's two lines of words and its edges take of it. */
const WORDS = 36;
/** The size of the pictures on cards in so many rows: Safari doesn't work out what is left of a row by itself. */
export function pictureIn(px: number, s: Pick<Screen, 'foot' | 'scale'>): number {
  const rows = rowsIn(px, s);
  const card = (px - s.foot - (TABS + PAD) * s.scale - (rows - 1) * GAP) / rows;
  return Math.floor(Math.max(40, Math.min(72, card - WORDS * s.scale)));
}
