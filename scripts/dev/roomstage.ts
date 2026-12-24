/**
 * The page `roomshot.mjs` photographs: a room by itself, without the game around it, so that whoever makes one sees
 * it a few seconds after changing a line. (The game's own way in is `?room=<design>`.)
 */
import { RoomView, type Shown } from '../../src/inside/view';
import { buildRoom, readRoom } from '../../src/inside/recipe';
import type { When } from '../../src/inside/sky';
import type { Hue, Paint } from '../../src/inside/colours';

/** The recipes, put there by the script. */
const rooms = () => (globalThis as unknown as { ROOMS: Record<string, unknown> }).ROOMS;

const canvas = document.querySelector('canvas')!;
const view = new RoomView(canvas, { pixelRatio: devicePixelRatio, shadows: true });

Object.assign(window, {
  stage: {
    view,
    show(id: string, o: { paint?: Partial<Paint>; outside?: Hue } = {}) {
      const read = readRoom(rooms()[id]);
      if (!read.room) throw new Error(`${id} ${read.notes.join('; ')}`);
      const room = buildRoom(read.room, o);
      view.show(room);
      return { notes: read.notes, tris: room.tris, toys: room.toys.length, parts: room.parts.length };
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
