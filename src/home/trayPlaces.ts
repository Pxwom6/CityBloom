import { HOME_KINDS } from '../data/homeThings';

/** Where on the tray's sheet of pictures (`tray.webp`) each thing is: in the shop's order, so many to a row. */
export const TRAY = {
  cols: 6,
  /** One picture (px of the sheet). */
  w: 132,
  h: 112,
  ids: HOME_KINDS.filter((k) => !k.old).map((k) => k.id),
};

/** A thing's picture, for something with the whole sheet as its background. */
export function pictureAt(id: string): { backgroundPosition: string } {
  const i = TRAY.ids.indexOf(id);
  const rows = Math.ceil(TRAY.ids.length / TRAY.cols);
  const at = (n: number, of: number) => `${of > 1 ? (n / (of - 1)) * 100 : 0}%`;
  return { backgroundPosition: `${at(i % TRAY.cols, TRAY.cols)} ${at(Math.floor(i / TRAY.cols), rows)}` };
}
/** The same for all of them: the sheet, and how large it is beside one picture. */
export const sheetOf = (url: string): string =>
  `background-image:url(${url});background-size:${TRAY.cols * 100}% ${Math.ceil(TRAY.ids.length / TRAY.cols) * 100}%`;
