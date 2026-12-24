import type { Recipe } from '../kit/recipe';

/** A ribbon over the roof: a plain, sunny slab, and a rainbow that climbs its front, loops over and comes down behind. */
const body = { w: 14, d: 13, floors: 15, win: 2.25, high: 1.75, sill: 0.7, bars: 'middle' };

const recipe: Recipe = {
  v: 1,
  id: 'R202-2',
  name: 'Ribbon over the roof',
  w: 16,
  d: 24,
  paint: {
    wall: 'cream',
    accent: 'tomato',
    sign: 'yellow',
    door: 'teal',
    awning: 'blue',
    wall_alt: 'periwinkle',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -8.75], o: { w: 7, d: 6.5, of: 'paving', layer: 1 } },

    {
      p: 'tow_floors',
      at: [0, 0, 1],
      o: {
        w: 13.5,
        d: 12.5,
        floors: 1,
        storey: 3.75,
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
      at: [0, 0.1, -5.25],
      o: { w: 5, h: 3, panes: 2, door: 'middle', base: 0.25, skin: 'door' },
    },
    { p: 'window', at: [4.75, 0.9, -5.25], o: { w: 2.25, h: 2, bars: 'middle' } },
    { p: 'window', at: [-4.75, 0.9, -5.25], o: { w: 2.25, h: 2, bars: 'middle' } },
    { p: 'window', at: [0, 0.9, 7.25], turn: 4, o: { w: 2, h: 2 }, row: [3, 4] },

    {
      p: 'tow_floors',
      at: [0, 3.75, 1],
      o: {
        ...body,
        apart: 5,
        gap: 4.5,
        gapOn: 'ends',
        on: 'ends',
        life: 'both',
        cornice: 0.9,
        out: 0.45,
        edge: 'coping',
      },
    },
    { p: 'tow_floors', at: [0, 3.75, 1], o: { ...body, win: 1.75, apart: 3.75, on: 'sides' } },
    {
      p: 'tow_ribbon',
      at: [0, 0, 1],
      o: { w: 4, d: 13.25, h: 48.75, rise: 7, from: 3.75, stripes: 4, thick: 1 },
    },
    { p: 'green_edge', at: [0, 48.75, 1], o: { w: 14, d: 13, h: 0.75, wide: 0.75, from: 0.5 } },

    { p: 'hedge', at: [5.75, 0, -11.25], o: { w: 4, h: 0.75 } },
    { p: 'hedge', at: [-5.75, 0, -11.25], o: { w: 4, h: 0.75 } },
    { p: 'tree_spot', at: [-5.75, 0, -8.5] },
    { p: 'tree_spot', at: [5.75, 0, 10] },
    { p: 'tree_spot', at: [-3, 0, 10] },
  ],
};
export default recipe;
