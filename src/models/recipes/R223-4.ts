import type { Recipe } from '../kit/recipe';

/** A tulip in bloom: a tall pale stem of flats that opens at the top into six great petals round a lit heart. */
const recipe: Recipe = {
  v: 1,
  id: 'R223-4',
  name: 'Tulip in bloom',
  w: 24,
  d: 24,
  paint: { wall: 'white', wall_alt: 'rose', accent: 'teal', awning: 'red', door: 'teal', sign: 'yellow' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -10.25], o: { w: 8, d: 3.5, of: 'paving', layer: 1 } },

    {
      p: 'tow_floors',
      at: [0, 0, 0.5],
      o: {
        w: 19,
        d: 19,
        plan: 'tube',
        sides: 12,
        floors: 1,
        storey: 5,
        win: 3,
        high: 3,
        sill: 0.75,
        skin: 'trim',
        bars: 'middle',
        on: 'not_front',
        cornice: 0.8,
        edge: 'hedge',
      },
    },
    {
      p: 'shopfront',
      at: [0, 0.1, -8.7],
      o: { w: 4, h: 3.5, panes: 2, door: 'middle', base: 0.25, skin: 'door' },
    },
    { p: 'canopy', at: [0, 3.75, -8.7], o: { w: 5, out: 2.5, h: 0.5, skin: 'accent' } },

    {
      p: 'tow_floors',
      at: [0, 5, 0.5],
      o: {
        w: 13,
        d: 13,
        plan: 'tube',
        sides: 12,
        floors: 18,
        win: 2.25,
        high: 1.75,
        sill: 0.7,
        bars: 'middle',
        frame: 'none',
        cornice: 0.6,
        out: 0.35,
      },
    },
    {
      p: 'tow_petals',
      at: [0, 59, 0.5],
      o: { r: 6.25, open: 10.5, h: 16, n: 6, skin: 'wall_alt', second: 'wall_alt' },
    },

    // Two leaves at the foot of the stem.
    { p: 'topiary', at: [7.25, 5, -1.5], o: { shape: 'ball', r: 1, h: 2.75, box: false } },
    { p: 'topiary', at: [-7.25, 5, -1.5], o: { shape: 'ball', r: 1, h: 2.75, box: false } },

    { p: 'hedge', at: [8, 0, -11.25], o: { w: 7, h: 0.75 } },
    { p: 'hedge', at: [-8, 0, -11.25], o: { w: 7, h: 0.75 } },
    { p: 'tree_spot', at: [10, 0, 10] },
    { p: 'tree_spot', at: [-10, 0, 10] },
    { p: 'tree_spot', at: [10, 0, -8.5] },
    { p: 'tree_spot', at: [-10, 0, -8.5] },
  ],
};
export default recipe;
