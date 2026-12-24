import type { Recipe, Use } from '../kit/recipe';

/** The barrel loft: two deep stripes of balconies under a great glass vault, the best room in the house. */
const body = { w: 13.5, d: 16, floors: 13, high: 1.75, sill: 0.7, bars: 'middle' };
const stack = (x: number, plants: number): Use => ({
  p: 'tow_balconies',
  at: [x, 4.5, -7.5],
  o: { w: 4, floors: 13, out: 1.5, skin: 'accent', walls: 'trim', door: 2.75, plants },
});

const recipe: Recipe = {
  v: 1,
  id: 'R212-3',
  name: 'Barrel loft',
  w: 16,
  d: 24,
  paint: { wall: 'mint', accent: 'coral', awning: 'blue', door: 'navy', metal: 'steel' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -9.75], o: { w: 6, d: 4.5, of: 'paving', layer: 1 } },

    {
      p: 'tow_floors',
      at: [0, 0, 0.5],
      o: {
        w: 14.25,
        d: 16.75,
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
    {
      p: 'shopfront',
      at: [0, 0.1, -7.9],
      o: { w: 5, h: 3.25, panes: 2, door: 'middle', base: 0.25, skin: 'door' },
    },
    { p: 'canopy', at: [0, 3.5, -7.9], o: { w: 5.5, out: 2, h: 0.5, skin: 'accent' } },
    { p: 'window', at: [4.75, 0.75, -7.9], o: { w: 2.25, h: 2.5, bars: 'middle' } },
    { p: 'window', at: [-4.75, 0.75, -7.9], o: { w: 2.25, h: 2.5, bars: 'middle' } },
    { p: 'window', at: [0, 0.9, 8.9], turn: 4, o: { w: 2.25, h: 2.25, frame: 'flat' }, row: [3, 4] },

    {
      p: 'tow_floors',
      at: [0, 4.5, 0.5],
      o: { ...body, win: 2.75, apart: 4.1, on: 'back', life: 'both', cornice: 1, out: 0.45 },
    },
    { p: 'tow_floors', at: [0, 4.5, 0.5], o: { ...body, win: 2.25, apart: 5, on: 'sides' } },
    { p: 'tow_floors', at: [0, 4.5, 0.5], o: { ...body, w: 3.5, win: 1.75, on: 'front', bars: 'none' } },
    stack(3.9, 4),
    stack(-3.9, 5),
    { p: 'glass_vault', at: [0, 43.5, 0.5], o: { w: 13, d: 15.5, h: 7, bays: 3, rib: 0.4 } },

    { p: 'hedge', at: [5.5, 0, -11.25], o: { w: 4.5, h: 0.75 } },
    { p: 'hedge', at: [-5.5, 0, -11.25], o: { w: 4.5, h: 0.75 } },
    { p: 'tree_spot', at: [5.5, 0, 10.75] },
    { p: 'tree_spot', at: [-5.5, 0, 10.75] },
  ],
};
export default recipe;
