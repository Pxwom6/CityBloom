import type { Recipe, Use } from '../kit/recipe';

/** Toy blocks stacked crosswise: a wide one, a deep one, a wide one, a deep one, with a garden on every ledge. */
const windows = { floors: 6, high: 1.75, sill: 0.7, edge: 'hedge' };
/** A wide block: windows in frames, and flowers on some of the sills. */
const wide = (y: number, x: number): Use => ({
  p: 'tow_floors',
  at: [x, y, 0],
  o: { ...windows, w: 14, d: 11, skin: 'wall', win: 2, apart: 3.1, life: 'both', cornice: 0.6, out: 0.35 },
});
/** A deep one: windows in tall strips. */
const deep = (y: number, z: number): Use => ({
  p: 'tow_floors',
  at: [0, y, z],
  o: {
    ...windows,
    w: 10.5,
    d: 16,
    skin: 'wall_alt',
    win: 1.75,
    apart: 3,
    frame: 'strip',
    frameSkin: 'trim',
    cornice: 0.6,
    out: 0.35,
  },
});

const recipe: Recipe = {
  v: 1,
  id: 'R203-2',
  name: 'Toy blocks stacked crosswise',
  w: 16,
  d: 24,
  paint: { wall: 'honey', wall_alt: 'lagoon', accent: 'tomato', awning: 'red', door: 'plum' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -9.5], o: { w: 6, d: 5, of: 'paving', layer: 1 } },
    {
      p: 'tow_floors',
      at: [0, 0, 0],
      o: {
        w: 11.5,
        d: 15,
        floors: 1,
        storey: 4,
        win: 2.25,
        high: 2.25,
        sill: 0.85,
        apart: 4.25,
        on: 'sides',
        frame: 'none',
        bars: 'middle',
        skin: 'trim',
      },
    },
    {
      p: 'shopfront',
      at: [0, 0.1, -7.5],
      o: { w: 5.5, h: 3.25, panes: 2, door: 'middle', base: 0.25, skin: 'door' },
    },
    { p: 'awning', at: [0, 3.8, -7.6], o: { w: 6, out: 2, drop: 0.75, stripes: 5, edge: 0.4 } },
    { p: 'window', at: [4.25, 0.9, -7.5], o: { w: 1.75, h: 2.25 } },
    { p: 'window', at: [-4.25, 0.9, -7.5], o: { w: 1.75, h: 2.25 } },
    { p: 'window', at: [0, 0.9, 7.5], turn: 4, o: { w: 2, h: 2 }, row: [3, 3.5] },

    deep(4, 0),
    wide(22, 0),
    deep(40, 0),
    wide(58, 0),
    { p: 'block', at: [0, 76, 0], o: { w: 5.5, d: 5.5, h: 3, skin: 'wall_alt' } },
    { p: 'hat_roof', at: [0, 79, 0], o: { w: 5.5, d: 5.5, rise: 2, eave: 0.5, courses: 1 } },

    { p: 'hedge', at: [5.5, 0, -11.25], o: { w: 4, h: 0.75 } },
    { p: 'hedge', at: [-5.5, 0, -11.25], o: { w: 4, h: 0.75 } },
    { p: 'tree_spot', at: [-5, 0, 10] },
    { p: 'tree_spot', at: [5, 0, 10] },
  ],
};
export default recipe;
