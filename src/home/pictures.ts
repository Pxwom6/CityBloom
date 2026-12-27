import { HOME_KINDS, type HomeKind } from '../data/homeThings';
import { buildRoom, type RoomRecipe } from '../inside/recipe';
import type { RoomView } from '../inside/view';
import { spanOf } from './rooms';

/** Pictures of the things for the tray, taken once with the rooms' own view: a few rows of them on a bare floor. */

const ROW = 3;
const SIZE = [132, 112] as const;
const taken = new Map<string, string>();

export const pictureOf = (kind: string): string | undefined => taken.get(kind);

const size = (k: HomeKind) => Math.max(k.w, k.d);

/**
 * Takes the next few that are wanted, or says that there are none left to take. (The view shows them for a moment that
 * nobody sees: whoever asks shows their room again at once.)
 */
export function nextPictures(view: RoomView, kinds: readonly HomeKind[] = HOME_KINDS): boolean {
  const want = kinds.filter((k) => !k.old && !taken.has(k.id)).slice(0, ROW * 4);
  if (!want.length) return false;
  // (Three of a size, out of the first dozen of the tray, are near enough each other to share a picture.)
  want.sort((a, b) => size(a) - size(b));
  want.length = Math.min(want.length, ROW);
  const { yaw, tilt, near } = view;
  for (let i = 0; i < want.length; i += ROW) {
    const row = want.slice(i, i + ROW);
    const cell = Math.max(...row.map(size)) / 8 + 0.7;
    const w = cell * row.length;
    const sheet: RoomRecipe = {
      ...{ v: 1, id: 'things', name: 'Things', w, d: cell, h: 0.03 },
      ...{
        floor: 'carpet',
        paint: { floor: 'linen', floor2: 'linen', wall: 'linen' },
        openings: [],
        pieces: [],
      },
    };
    row.forEach((k, n) => {
      const [x0, z0, x1, z1] = spanOf(k);
      const at = [w / 2 - (n + 0.5) * cell - (x0 + x1) / 2, 0, -(z0 + z1) / 2] as [number, number, number];
      sheet.pieces.push({ p: k.p, o: { ...k.o }, at });
    });
    const built = buildRoom(sheet, { loose: true });
    // (Of the room only its floor: a room has a door, whether or not it is asked for.)
    built.parts = built.parts.filter((p) => p.of >= 0 || p.c.startsWith('floor'));
    built.panes = [];
    view.show(built);
    view.setPose({ yaw: 0.42, tilt: 0.5, near: 1 });
    view.draw(performance.now());
    row.forEach((k, n) => {
      const box = view.boxOf(built.loose![n]!.mover);
      if (!box) return;
      const [x0, y0, x1, y1] = view.frameOf(box.min, box.max);
      const c = document.createElement('canvas');
      [c.width, c.height] = SIZE;
      const px = view.canvas.width / view.canvas.clientWidth || 1;
      const s = Math.min(SIZE[0] / (x1 - x0), SIZE[1] / (y1 - y0)) / 1.12;
      const [mw, mh] = [SIZE[0] / s, SIZE[1] / s];
      const [mx, my] = [(x0 + x1) / 2 - mw / 2, (y0 + y1) / 2 - mh / 2];
      c.getContext('2d')!.drawImage(view.canvas, mx * px, my * px, mw * px, mh * px, 0, 0, ...SIZE);
      taken.set(k.id, c.toDataURL('image/jpeg', 0.9));
    });
  }
  view.setPose({ yaw, tilt, near });
  return true;
}
