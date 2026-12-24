/**
 * The page `roomshot.mjs` photographs: a room by itself, without the game around it, so that whoever makes one sees
 * it a few seconds after changing a line. (The game's own way in is `?room=<design>`.)
 */
import { RoomView, type Shown } from '../../src/inside/view';
import { buildRoom, readRoom, type Built, type RoomRecipe } from '../../src/inside/recipe';
import { FURNITURE } from '../../src/inside/pieces';
import type { When } from '../../src/inside/sky';

/** The recipes, put there by the script. */
const rooms = () => (globalThis as unknown as { ROOMS: Record<string, unknown> }).ROOMS;
const canvas = document.querySelector('canvas')!;
const view = new RoomView(canvas, { pixelRatio: devicePixelRatio, shadows: true });

function show(room: Built, notes: string[]) {
  view.show(room);
  const { walls: _w, parts, toys, places, tris } = room;
  return { notes, room: tris, toys: toys.length, parts: parts.length, places: places.length };
}

/** The furniture itself, in rows on a bare floor: `ids`, or a whole shelf. */
function sheet(ids: string[], across: number, apart: [number, number]) {
  const rows = Math.ceil(ids.length / across);
  const [w, d] = [across * apart[0], rows * apart[1]];
  const r: RoomRecipe = {
    v: 1,
    id: 'sheet',
    name: 'Sheet',
    w,
    d,
    h: 2.6,
    floor: 'carpet',
    paint: { floor: 'linen' },
    openings: [],
    pieces: [],
  };
  ids.forEach((id, i) => {
    const p = FURNITURE.get(id)!;
    const y = p.zero === 'wall' ? 1 : 0;
    r.pieces.push({
      p: id,
      at: [w / 2 - ((i % across) + 0.5) * apart[0], y, d / 2 - (Math.floor(i / across) + 0.35) * apart[1]],
    });
  });
  return show(buildRoom(r), []);
}

Object.assign(window, {
  stage: {
    view,
    furniture: () => [...FURNITURE.values()].map((p) => [p.id, p.shelf, p.zero]),
    sheet,
    show(id: string) {
      const read = readRoom(rooms()[id]);
      if (!read.room) throw new Error(`${id} ${read.notes.join('; ')}`);
      return show(buildRoom(read.room), read.notes);
    },
    when: (w: When) => view.setWhen(w),
    people: (p: Shown[]) => view.setPeople(p),
    draw(n = 3) {
      view.resize(innerWidth, innerHeight, { x: 0, y: 0, w: innerWidth, h: innerHeight });
      for (let i = 0; i < n; i++) view.draw(1000 + (view.stats.frames + 1) * 16.7);
      return { ...view.stats, bytes: view.bytes() };
    },
  },
});
