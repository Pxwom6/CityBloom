import type { Recipe, Use } from '../kit/recipe';

/** The seaside front: rounded shoulders, an eyebrow over every storey, and a tall fin up the middle with a ball on top. */
const body = { w: 20, d: 15, plan: 'cut', r: 4, which: 'front', storey: 3.25, high: 1.75, sill: 0.8 };
const stack = (x: number): Use => ({
  p: 'tow_balconies',
  at: [x, 4.5, -7],
  o: {
    w: 4.5,
    floors: 13,
    storey: 3.25,
    out: 1.25,
    skin: 'accent',
    walls: 'none',
    door: 3.5,
    plants: 6,
    lid: false,
  },
});

const recipe: Recipe = {
  v: 1,
  id: 'R212',
  name: 'Seaside front with a fin',
  w: 24,
  d: 24,
  paint: { wall: 'white', accent: 'periwinkle', sign: 'yellow', awning: 'blue', door: 'plum' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -9.5], o: { w: 9, d: 5, of: 'paving', layer: 1 } },

    {
      p: 'tow_floors',
      at: [0, 0, 0.5],
      o: {
        ...body,
        w: 21,
        d: 16,
        storey: 4.5,
        floors: 1,
        win: 3,
        high: 2.75,
        apart: 4.25,
        skin: 'trim',
        frame: 'none',
        gap: 7,
        bars: 'middle',
        edge: 'hedge',
      },
    },
    {
      p: 'shopfront',
      at: [0, 0.1, -7.5],
      o: { w: 6, h: 3.25, panes: 2, door: 'middle', base: 0.25, skin: 'door' },
    },
    { p: 'canopy', at: [0, 3.5, -7.5], o: { w: 7.5, out: 2.5, h: 0.5, skin: 'accent' } },

    // Thirteen storeys, long windows that turn the corners, balconies either side of the fin.
    {
      p: 'tow_floors',
      at: [0, 4.5, 0.5],
      o: {
        ...body,
        floors: 13,
        win: 4,
        apart: 4.5,
        on: 'not_front',
        bars: 'middle',
        cornice: 0.8,
        out: 0.45,
        edge: 'hedge',
      },
    },
    stack(3.4),
    stack(-3.4),
    { p: 'block', at: [0, 4.5, -7.75], o: { w: 1.25, d: 3, h: 48, skin: 'accent' } },
    { p: 'topiary', at: [0, 52.5, -7.75], o: { shape: 'ball', r: 0.75, h: 2, box: false } },

    // A round-cornered room on the roof.
    {
      p: 'tow_floors',
      at: [0, 46.75, 1.5],
      o: {
        ...body,
        w: 11,
        d: 8,
        r: 2.5,
        floors: 1,
        storey: 3.75,
        win: 2.75,
        high: 2.25,
        sill: 0.6,
        apart: 3.25,
        skin: 'trim',
        cornice: 0.6,
        out: 0.5,
      },
    },

    { p: 'hedge', at: [8.25, 0, -11.25], o: { w: 6.5, h: 0.75 } },
    { p: 'hedge', at: [-8.25, 0, -11.25], o: { w: 6.5, h: 0.75 } },
    { p: 'tree_spot', at: [-9.75, 0, 10.5] },
    { p: 'tree_spot', at: [9.75, 0, 10.5] },
    { p: 'tree_spot', at: [10.5, 0, -8.5] },
  ],
};
export default recipe;
