import type { Recipe } from '../kit/recipe';

/** The moon gate: a broad white slab with a round hole right through it, big enough for the moon. */
const recipe: Recipe = {
  v: 1,
  id: 'R223-5',
  name: 'Moon gate',
  w: 24,
  d: 24,
  paint: { wall: 'white', accent: 'sunflower', awning: 'blue', door: 'navy', sign: 'yellow' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -9], o: { w: 9, d: 6, of: 'paving', layer: 1 } },

    {
      p: 'tow_floors',
      at: [0, 0, 0.5],
      o: {
        w: 23,
        d: 13,
        floors: 1,
        storey: 5,
        win: 3,
        high: 3,
        sill: 0.75,
        apart: 4.25,
        gap: 7,
        skin: 'trim',
        bars: 'middle',
        edge: 'hedge',
      },
    },
    {
      p: 'shopfront',
      at: [0, 0.1, -6],
      o: { w: 6, h: 3.5, panes: 2, door: 'middle', base: 0.25, skin: 'door' },
    },
    { p: 'canopy', at: [0, 3.75, -6], o: { w: 7, out: 2.5, h: 0.5, skin: 'accent' } },

    {
      p: 'tow_moon_gate',
      at: [0, 5, 0.5],
      o: {
        w: 21.5,
        d: 11,
        hole: 7.5,
        up: 50,
        rim: 0.9,
        floors: 23,
        win: 2.5,
        high: 1.75,
        sill: 0.7,
        apart: 4.1,
        frame: 'none',
        bars: 'middle',
        lining: 'accent',
        cornice: 1,
        edge: 'hedge',
      },
    },

    { p: 'hedge', at: [8.25, 0, -11.25], o: { w: 6.5, h: 0.75 } },
    { p: 'hedge', at: [-8.25, 0, -11.25], o: { w: 6.5, h: 0.75 } },
    { p: 'tree_spot', at: [10, 0, -9] },
    { p: 'tree_spot', at: [-10, 0, -9] },
    { p: 'tree_spot', at: [10, 0, 10] },
    { p: 'tree_spot', at: [-10, 0, 10] },
  ],
};
export default recipe;
