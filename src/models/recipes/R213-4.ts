import type { Recipe, Use } from '../kit/recipe';

/** Two slabs that slipped: a tall one behind, a shorter one before it, and a pale fin between them that tops both. */
const body = {
  w: 9,
  d: 13.5,
  high: 1.75,
  sill: 0.7,
  win: 2.25,
  apart: 4,
  bars: 'middle',
  cornice: 0.8,
  edge: 'hedge',
};
const stack = (x: number, z: number, floors: number, plants: number): Use => ({
  p: 'tow_balconies',
  at: [x, 4.5, z],
  o: { w: 5.5, floors, out: 1.4, skin: 'accent', walls: 'trim', door: 3.75, plants },
});

const recipe: Recipe = {
  v: 1,
  id: 'R213-4',
  name: 'Two slipped slabs',
  w: 24,
  d: 24,
  paint: { wall: 'honey', wall_alt: 'cream', accent: 'larch', awning: 'blue', door: 'navy' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'grass' } },
    { p: 'ground', at: [-3, 0, -9.5], o: { w: 9, d: 5, of: 'paving', layer: 1 } },

    {
      p: 'tow_floors',
      at: [0, 0, 0.75],
      o: {
        w: 21,
        d: 19,
        floors: 1,
        storey: 4.5,
        win: 2.5,
        high: 2.75,
        sill: 0.8,
        apart: 4.25,
        gap: 0,
        skin: 'trim',
        on: 'not_front',
        edge: 'hedge',
      },
    },
    {
      p: 'shopfront',
      at: [-3.5, 0.1, -8.75],
      o: { w: 6, h: 3.25, panes: 2, door: 'middle', base: 0.25, skin: 'door' },
    },
    { p: 'canopy', at: [-3.5, 3.5, -8.75], o: { w: 6.5, out: 2.25, h: 0.5, skin: 'accent' } },
    { p: 'window', at: [5.25, 0.75, -8.75], o: { w: 3, h: 2.75, bars: 'middle' }, row: [2, 4.25] },
    { p: 'window', at: [-8.5, 0.75, -8.75], o: { w: 2.25, h: 2.75, bars: 'middle' } },

    { p: 'tow_floors', at: [5.5, 4.5, -1], o: { ...body, floors: 16, on: 'not_front' } },
    {
      p: 'tow_floors',
      at: [-5.5, 4.5, 2.5],
      o: { ...body, floors: 22, on: 'not_front', skin: 'wall_alt' },
    },
    stack(5.5, -7.75, 15, 4),
    stack(-5.5, -4.25, 21, 5),
    { p: 'block', at: [0, 4.5, 0.75], o: { w: 2.5, d: 11, h: 70, skin: 'trim' } },

    { p: 'hedge', at: [7.5, 0, -11.25], o: { w: 7.5, h: 0.75 } },
    { p: 'hedge', at: [-9.75, 0, -11.25], o: { w: 3.5, h: 0.75 } },
    { p: 'tree_spot', at: [-9.75, 0, 11] },
    { p: 'tree_spot', at: [9.75, 0, 11] },
  ],
};
export default recipe;
