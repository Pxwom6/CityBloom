import type { Recipe, Use } from '../kit/recipe';

/** The court: a broad house of flats standing on three great archways, with a flag on each of its two towers. */
const body = { w: 22, d: 12, floors: 10, storey: 3.1, high: 1.75, sill: 0.7, bars: 'middle' };
const tower = (x: number): Use[] => [
  { p: 'block', at: [x, 44, 0], o: { w: 4, d: 11.5, h: 4.5, skin: 'wall' } },
  { p: 'band', at: [x, 47.75, 0], o: { w: 4, d: 11.5, style: 'cornice', h: 0.75, out: 0.5 } },
  { p: 'round_window', at: [x, 46, -5.75], o: { r: 1, bars: 'cross' } },
  { p: 'round_window', at: [x, 46, 5.75], turn: 4, o: { r: 1, bars: 'cross' } },
  { p: 'pennant', at: [x, 48.5, 0], o: { h: 4.5, w: 2.25, skin: 'awning' } },
];
const stack = (x: number): Use => ({
  p: 'tow_balconies',
  at: [x, 13, -6],
  o: { w: 3, floors: 10, storey: 3.1, out: 1.25, skin: 'accent', walls: 'trim', wall: 0.5, door: 2.25 },
});

const recipe: Recipe = {
  v: 1,
  id: 'R202',
  name: 'Three archways',
  w: 24,
  d: 24,
  paint: { wall: 'rose', accent: 'sunflower', awning: 'red', door: 'teal', sign: 'yellow' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, 0], o: { w: 21, d: 23, of: 'paving', layer: 1 } },

    // The archways, and the ways in under them.
    { p: 'tow_gate', at: [0, 0, 0], o: { w: 22, d: 12, h: 13, n: 3, arch: 5, tall: 10.5, skin: 'wall' } },
    { p: 'band', at: [0, 12.5, 0], o: { w: 22, d: 12, style: 'line', h: 0.75, out: 0.4 } },
    {
      p: 'block',
      at: [0, 0, 1.5],
      o: { w: 5.5, d: 5, h: 4.5, skin: 'accent', corner: 'cut', which: 'front', r: 1 },
    },
    {
      p: 'shopfront',
      at: [0, 0.1, -1],
      o: { w: 3.5, h: 3.25, panes: 2, door: 'middle', base: 0.25, skin: 'door' },
    },
    { p: 'green_edge', at: [0, 4.5, 1.5], o: { w: 5.5, d: 5, h: 0.75, wide: 0.75 } },

    // Ten storeys, a stack of balconies over each pier.
    {
      p: 'tow_floors',
      at: [0, 13, 0],
      o: { ...body, win: 2.25, apart: 4.2, on: 'back', life: 'both', edge: 'coping' },
    },
    { p: 'tow_floors', at: [0, 13, 0], o: { ...body, win: 2, apart: 4.25, on: 'sides' } },
    { p: 'tow_floors', at: [0, 13, 0], o: { ...body, win: 2.5, apart: 7.3, on: 'front', life: 'boxes' } },
    stack(3.65),
    stack(-3.65),
    ...tower(8.75),
    ...tower(-8.75),

    { p: 'tree_spot', at: [-11, 0, -10.5] },
    { p: 'tree_spot', at: [11, 0, -10.5] },
    { p: 'tree_spot', at: [-11, 0, 10.5] },
    { p: 'tree_spot', at: [11, 0, 10.5] },
    { p: 'planter', at: [3.65, 0, -8.5], o: { w: 2.5, d: 1.5, h: 0.5, tall: 0.5, skin: 'accent' } },
    { p: 'planter', at: [-3.65, 0, -8.5], o: { w: 2.5, d: 1.5, h: 0.5, tall: 0.5, skin: 'accent' } },
  ],
};
export default recipe;
