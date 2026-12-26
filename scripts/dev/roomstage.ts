/**
 * The page `roomshot.mjs` photographs: a room by itself, without the game around it, so that whoever makes one sees
 * it a few seconds after changing a line. (The game's own way in is `?room=<design>`.)
 */
import { RoomView, type Shown } from '../../src/inside/view';
import { buildRoom, readRoom, type Built, type RoomRecipe, type RoomUse } from '../../src/inside/recipe';
import { FURNITURE } from '../../src/inside/pieces';
import type { When } from '../../src/inside/sky';
import { gather } from '../../src/inside/gather';
import { openSite } from '../../src/inside/site';
import { pretend } from '../../src/inside/pretend';
import type { Coat } from '../../src/inside/paint';
import { COLOURS } from '../../src/models/kit/colours';
import type { Recipe } from '../../src/models/kit/recipe';

/** The recipes of the rooms, and of the buildings they are in, put there by the script. */
const put = globalThis as unknown as { ROOMS: object[]; HOUSES: { default: Recipe }[] };
// (Not until they are asked for: this file is read before the script has put them there.)
let kept: { rooms: ReturnType<typeof gather>; houses: Map<string, Recipe> } | null = null;
const recipes = () =>
  (kept ??= {
    rooms: gather(Object.fromEntries(put.ROOMS.map((r, i) => [i, r]))),
    houses: new Map(put.HOUSES.map((h) => [h.default?.id, h.default])),
  });
const canvas = document.querySelector('canvas')!;
const view = new RoomView(canvas, { pixelRatio: devicePixelRatio, shadows: true });

function show(room: Built, notes: string[]) {
  view.show(room);
  const { walls: _w, parts, toys, places, tris } = room;
  return { notes, room: tris, toys: toys.length, parts: parts.length, places: places.length };
}

/** The furniture itself, in rows on a bare floor: `ids`, or a whole shelf. */
/** Furniture in rows: pieces by name, or a name and how it is to be. */
function sheet(ids: (string | [string, RoomUse['o']])[], across: number, apart: [number, number]) {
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
  ids.forEach((want, i) => {
    const [id, o] = typeof want === 'string' ? [want, {}] : want;
    const p = FURNITURE.get(id)!;
    const y = p.zero === 'wall' ? 1 : 0;
    r.pieces.push({
      p: id,
      o,
      at: [w / 2 - ((i % across) + 0.5) * apart[0], y, d / 2 - (Math.floor(i / across) + 0.35) * apart[1]],
    });
  });
  return show(buildRoom(r), []);
}

Object.assign(window, {
  stage: {
    view,
    furniture: () => recipes() && [...FURNITURE.values()].map((p) => [p.id, p.shelf, p.zero]),
    sheet,
    /** A door in no city: the design's room, or one dressed for its trade, with somebody in it. */
    open(design: string, when: When, seed = 1, o: { empty?: boolean; dressed?: boolean } = {}) {
      const { rooms, houses } = recipes();
      const house = houses.get(design);
      const coat: Coat = {};
      for (const [role, c] of Object.entries(house?.paint ?? {}))
        coat[role as keyof Coat] = COLOURS[c as keyof typeof COLOURS] ?? c;
      const own = o.dressed ? null : (rooms.get(design) ?? null);
      const site = pretend({ design, name: house?.name, coat, when, seed, high: when.high });
      const notes = own ? readRoom(own).notes : [];
      const { built, cast, ground } = openSite(site, own);
      view.setWhen(site.when);
      const out = show(built, notes);
      view.setPeople(o.empty ? [] : cast);
      return {
        ...out,
        own: !!own,
        size: [built.w, built.d],
        people: cast.map((c) => `${c.guest.person.first} ${c.guest.person.age} ${c.guest.as} ${c.pose}`),
        unreached: ground.toys.filter((t) => !t.from).map((t) => built.toys[t.i]!.name),
      };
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
