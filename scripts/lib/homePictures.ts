import { HOME_KINDS, type HomeKind } from '../../src/data/homeThings';
import { spanOf } from '../../src/home/rooms';
import { TRAY } from '../../src/home/trayPlaces';
import { buildRoom, type Built } from '../../src/inside/recipe';
import type { RoomView } from '../../src/inside/view';

/**
 * The pictures in the tray the mayor's house is furnished from, all on one sheet (`src/home/tray.webp`): taken with the
 * rooms' own view by `scripts/dev/homepictures.mjs`, whenever a thing looks otherwise than it did (`traySum`).
 */

/** One of the things on a bare floor, with nothing else about it. */
function onItsOwn(k: HomeKind): Built {
  const [x0, z0, x1, z1] = spanOf(k);
  const cell = Math.max(k.w, k.d) / 8 + 0.7;
  const built = buildRoom(
    {
      ...{ v: 1, id: 'thing', name: 'A thing', w: cell, d: cell, h: 0.03 },
      ...{ floor: 'carpet', paint: { floor: 'linen', floor2: 'linen', wall: 'linen' }, openings: [] },
      pieces: [{ p: k.p, o: { ...k.o }, at: [-(x0 + x1) / 2, 0, -(z0 + z1) / 2] }],
    },
    { loose: true },
  );
  // (Of the room only its floor: a room has a door, whether or not it is asked for.)
  built.parts = built.parts.filter((p) => p.of >= 0 || p.c.startsWith('floor'));
  built.panes = [];
  return built;
}

/** The sheet, drawn: the view's canvas is to be `TRAY`'s shape and a good deal larger than one picture. */
export function drawTray(view: RoomView): HTMLCanvasElement {
  const sheet = document.createElement('canvas');
  const rows = Math.ceil(TRAY.ids.length / TRAY.cols);
  [sheet.width, sheet.height] = [TRAY.cols * TRAY.w, rows * TRAY.h];
  const c = sheet.getContext('2d')!;
  c.imageSmoothingQuality = 'high';
  const px = view.canvas.width / view.canvas.clientWidth || 1;
  TRAY.ids.forEach((id, i) => {
    const built = onItsOwn(HOME_KINDS.find((k) => k.id === id)!);
    view.show(built);
    view.setPose({ yaw: 0.42, tilt: 0.5, near: 1 });
    view.draw(performance.now());
    const box = view.boxOf(built.loose![0]!.mover)!;
    const [x0, y0, x1, y1] = view.frameOf(box.min, box.max);
    const s = Math.min(TRAY.w / (x1 - x0), TRAY.h / (y1 - y0)) / 1.12;
    const [w, h] = [TRAY.w / s, TRAY.h / s];
    const [x, y] = [(x0 + x1) / 2 - w / 2, (y0 + y1) / 2 - h / 2];
    const to = [(i % TRAY.cols) * TRAY.w, Math.floor(i / TRAY.cols) * TRAY.h] as const;
    c.drawImage(view.canvas, x * px, y * px, w * px, h * px, ...to, TRAY.w, TRAY.h);
  });
  return sheet;
}

/** A number for how everything in the tray looks, to the millimetre: another one, and the sheet is of yesterday. */
export function traySum(): string {
  let h = 0x811c9dc5;
  const put = (v: number) => {
    for (const b of [v & 255, (v >> 8) & 255, (v >> 16) & 255]) h = Math.imul(h ^ b, 0x01000193);
  };
  for (const id of TRAY.ids) {
    for (const p of onItsOwn(HOME_KINDS.find((k) => k.id === id)!).parts) {
      for (const ch of p.c) put(ch.charCodeAt(0));
      put(Math.round(p.gloss * 100));
      for (const v of p.t) put(Math.round(v * 1000));
    }
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}
