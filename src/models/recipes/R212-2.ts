import type { Recipe, Use } from '../kit/recipe';

/** A folded paper front: its faces go in and out like a fan, and each fold ends in a gable of its own. */
const body = { w: 14, d: 15, r: 1.5, plan: 'folded', floors: 14, high: 1.75, sill: 0.7 };
const gable = (x: number): Use => ({
  p: 'gable_roof',
  at: [x, 46.25, 0.5],
  o: { w: 4.65, d: 15.25, rise: 3.5, eave: 0.05, verge: 0.25, courses: 2, boards: 'trim', ridge: 'none' },
});

const recipe: Recipe = {
  v: 1,
  id: 'R212-2',
  name: 'Folded front with three gables',
  w: 16,
  d: 24,
  paint: { wall: 'periwinkle', accent: 'sunflower', roof: 'slate', awning: 'red', door: 'plum' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -9.5], o: { w: 7, d: 5, of: 'paving', layer: 1 } },

    {
      p: 'tow_floors',
      at: [0, 0, 0.5],
      o: {
        w: 14.5,
        d: 15.5,
        floors: 1,
        storey: 4.25,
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
      at: [0, 0.1, -7.25],
      o: { w: 5.5, h: 3.25, panes: 2, door: 'middle', base: 0.25, skin: 'door' },
    },
    { p: 'awning', at: [0, 3.8, -7.35], o: { w: 6, out: 2, drop: 0.75, stripes: 5, edge: 0.4 } },
    { p: 'window', at: [5, 0.75, -7.25], o: { w: 2.25, h: 2.5, bars: 'middle' } },
    { p: 'window', at: [-5, 0.75, -7.25], o: { w: 2.25, h: 2.5, bars: 'middle' } },
    { p: 'window', at: [0, 0.9, 8.25], turn: 4, o: { w: 2.25, h: 2.25, frame: 'flat' }, row: [3, 4.5] },

    // The folds: a window in every face, and a bay of balconies up each side.
    {
      p: 'tow_floors',
      at: [0, 4.25, 0.5],
      o: { ...body, win: 1.75, apart: 3.2, on: 'ends', bars: 'middle', lines: 0 },
    },
    { p: 'tow_floors', at: [0, 4.25, 0.5], o: { ...body, win: 1.75, apart: 3.2, on: 'all' } },

    // Three gables, each over a fold, with a round window in it.
    { p: 'gable', at: [0, 46.25, 0.5], o: { w: 4.65, d: 14.75, rise: 3.5, skin: 'trim' }, row: [3, 4.65] },
    gable(0),
    gable(4.65),
    gable(-4.65),
    { p: 'round_window', at: [0, 47.5, -6.9], o: { r: 0.75, bars: 'cross' }, row: [3, 4.65] },
    { p: 'round_window', at: [0, 47.5, 7.9], turn: 4, o: { r: 0.75, bars: 'cross' }, row: [3, 4.65] },

    { p: 'hedge', at: [5.75, 0, -11.25], o: { w: 4, h: 0.75 } },
    { p: 'hedge', at: [-5.75, 0, -11.25], o: { w: 4, h: 0.75 } },
    { p: 'tree_spot', at: [5, 0, 10.5] },
    { p: 'tree_spot', at: [-5, 0, 10.5] },
  ],
};
export default recipe;
