import type { Recipe } from '../kit/recipe';

/** A tall old roof: a calm brick tower with narrower shoulders, and a steep roof with a window in each slope. */
const body = { high: 1.75, sill: 0.7, win: 2.25, bars: 'middle' };

const recipe: Recipe = {
  v: 1,
  id: 'R213-3',
  name: 'Tall old roof',
  w: 24,
  d: 24,
  paint: { roof: 'slate', wall: 'brick', accent: 'verdigris', awning: 'green', door: 'teal', sign: 'yellow' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -10], o: { w: 9, d: 4, of: 'paving', layer: 1 } },

    {
      p: 'tow_floors',
      at: [0, 0, 0.5],
      o: {
        w: 20,
        d: 18,
        floors: 1,
        storey: 5,
        win: 2.5,
        high: 3.25,
        sill: 0.75,
        apart: 4.25,
        gap: 7,
        skin: 'trim',
        bars: 'cross',
        cornice: 0.7,
        out: 0.4,
      },
    },
    {
      p: 'shopfront',
      at: [0, 0.1, -8.5],
      o: { w: 6, h: 3.5, panes: 2, door: 'middle', base: 0.25, skin: 'door' },
    },
    { p: 'awning', at: [0, 4, -8.6], o: { w: 6.5, out: 2, drop: 0.75, stripes: 5, edge: 0.4 } },

    {
      p: 'tow_floors',
      at: [0, 5, 0.5],
      o: {
        ...body,
        w: 19,
        d: 17,
        floors: 9,
        apart: 4.25,
        life: 'both',
        cornice: 1,
        out: 0.45,
        edge: 'hedge',
      },
    },
    {
      p: 'tow_floors',
      at: [0, 32, 0.5],
      o: { ...body, w: 14.5, d: 14.5, floors: 10, apart: 4.25, cornice: 1.2, out: 0.6 },
    },

    // The roof, a window in each slope.
    {
      p: 'cone_roof',
      at: [0, 62, 0.5],
      o: { r: 7.25, rise: 12, eave: 0.4, courses: 4, sides: 4, flared: true, skin: 'roof', finial: 'sign' },
    },
    { p: 'dormer', at: [0, 62.75, -5.75], o: { w: 2.5, h: 1.75, d: 2.5, skin: 'trim' } },
    { p: 'dormer', at: [0, 62.75, 6.75], turn: 4, o: { w: 2.5, h: 1.75, d: 2.5, skin: 'trim' } },
    { p: 'dormer', at: [6.25, 62.75, 0.5], turn: 6, o: { w: 2.5, h: 1.75, d: 2.5, skin: 'trim' } },
    { p: 'dormer', at: [-6.25, 62.75, 0.5], turn: 2, o: { w: 2.5, h: 1.75, d: 2.5, skin: 'trim' } },

    { p: 'hedge', at: [8.25, 0, -11.25], o: { w: 6.5, h: 0.75 } },
    { p: 'hedge', at: [-8.25, 0, -11.25], o: { w: 6.5, h: 0.75 } },
    { p: 'tree_spot', at: [-9.75, 0, 10.75] },
    { p: 'tree_spot', at: [9.75, 0, 10.75] },
  ],
};
export default recipe;
