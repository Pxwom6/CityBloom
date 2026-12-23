import type { Recipe } from '../kit/recipe';

/** A temple on the roof: a pale, quiet block of large flats, and on top of it a pillared pavilion under a green gable. */
const body = { w: 13, d: 17, floors: 7, high: 2, sill: 0.7, frame: 'none' };
const post = { w: 7.5, n: 4, r: 0.4, h: 4.5, sides: 6 };

const recipe: Recipe = {
  v: 1,
  id: 'R221',
  name: 'Temple on the roof',
  w: 16,
  d: 24,
  paint: {
    wall: 'ivory',
    wall_alt: 'white',
    accent: 'navy',
    roof: 'pine',
    door: 'navy',
    sign: 'yellow',
    awning: 'blue',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -10], o: { w: 6, d: 4, of: 'paving', layer: 1 } },

    // The foot, and a pillared way in that says what is on the roof.
    {
      p: 'tow_floors',
      at: [0, 0, 0.5],
      o: {
        w: 14,
        d: 18,
        floors: 1,
        storey: 4.5,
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
    { p: 'porch', at: [0, 0, -8.5], o: { w: 5, out: 2, h: 3.25, roof: 'gable', step: 0.25 } },
    { p: 'door', at: [0, 0.25, -8.5], o: { w: 2.5, h: 3, leaves: 2, glass: 'full' } },
    { p: 'window', at: [5, 0.75, -8.5], o: { w: 2.25, h: 2.75, bars: 'cross' } },
    { p: 'window', at: [-5, 0.75, -8.5], o: { w: 2.25, h: 2.75, bars: 'cross' } },
    { p: 'window', at: [0, 0.75, 9.5], turn: 4, o: { w: 2.25, h: 2.75, frame: 'thin' }, row: [3, 4] },

    {
      p: 'tow_floors',
      at: [0, 4.5, 0.5],
      o: { ...body, win: 2.5, apart: 4, on: 'back', bars: 'middle', cornice: 1, out: 0.45 },
    },
    {
      p: 'tow_floors',
      at: [0, 4.5, 0.5],
      o: { ...body, win: 2.5, apart: 5.25, on: 'sides', bars: 'middle' },
    },
    {
      p: 'tow_balconies',
      at: [0, 4.5, -8],
      o: {
        w: 3.5,
        bays: 3,
        floors: 7,
        out: 1.5,
        skin: 'accent',
        walls: 'trim',
        wall: 0.5,
        door: 2.75,
        plants: 5,
      },
    },

    // The temple.
    { p: 'green_edge', at: [0, 25.5, 0.5], o: { w: 13, d: 17, h: 0.75, wide: 0.5 } },
    { p: 'block', at: [0, 25.5, 0.75], o: { w: 9.5, d: 13, h: 0.5, skin: 'trim' } },
    {
      p: 'tow_floors',
      at: [0, 26, 0.75],
      o: {
        w: 6,
        d: 9,
        floors: 1,
        storey: 4.5,
        win: 2,
        high: 3,
        sill: 0.4,
        apart: 3,
        frame: 'none',
        skin: 'wall_alt',
      },
    },
    { p: 'pillars', at: [0, 26, -4.75], o: post },
    { p: 'pillars', at: [0, 26, 6.25], turn: 4, o: post },
    { p: 'block', at: [0, 30.5, 0.75], o: { w: 9, d: 12.5, h: 0.5, skin: 'trim' } },
    { p: 'gable', at: [0, 31, 0.75], o: { w: 9, d: 12, rise: 2.5, skin: 'trim' } },
    {
      p: 'gable_roof',
      at: [0, 31, 0.75],
      o: { w: 9, d: 12, rise: 2.5, eave: 0.4, verge: 0.3, courses: 3, skin: 'accent' },
    },

    { p: 'topiary', at: [4.25, 0, -9.25], o: { shape: 'cone', r: 0.75, h: 2.5 } },
    { p: 'topiary', at: [-4.25, 0, -9.25], o: { shape: 'cone', r: 0.75, h: 2.5 } },
    { p: 'hedge', at: [5.5, 0, -11.25], o: { w: 4.5, h: 0.75 } },
    { p: 'hedge', at: [-5.5, 0, -11.25], o: { w: 4.5, h: 0.75 } },
    { p: 'tree_spot', at: [5, 0, 11] },
    { p: 'tree_spot', at: [-5, 0, 11] },
  ],
};
export default recipe;
