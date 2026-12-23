import type { Recipe } from '../kit/recipe';

/** A greenhouse on top: calm storeys in a sunny colour, wearing a glasshouse that glows like a lamp at night. */
const body = { w: 13.5, d: 16, floors: 8, high: 1.75, sill: 0.7, bars: 'middle' };

const recipe: Recipe = {
  v: 1,
  id: 'R211',
  name: 'Greenhouse on top',
  w: 16,
  d: 24,
  paint: { wall: 'lagoon', accent: 'sunflower', awning: 'green', door: 'plum', wood: 'larch' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -10], o: { w: 8, d: 4, of: 'paving', layer: 1 } },

    {
      p: 'tow_floors',
      at: [0, 0, 0.5],
      o: {
        w: 14.5,
        d: 17,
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
      at: [0, 0.1, -8],
      o: { w: 5.5, h: 3.25, panes: 2, door: 'middle', base: 0.25, skin: 'door' },
    },
    { p: 'awning', at: [0, 3.8, -8.1], o: { w: 6, out: 2, drop: 0.75, stripes: 5, edge: 0.4 } },
    { p: 'window', at: [5, 0.75, -8], o: { w: 2.5, h: 2.5, bars: 'middle' } },
    { p: 'window', at: [-5, 0.75, -8], o: { w: 2.5, h: 2.5, bars: 'middle' } },
    {
      p: 'window',
      at: [0, 0.9, 9],
      turn: 4,
      o: { w: 2.5, h: 2.25, bars: 'middle', frame: 'thin' },
      row: [3, 4.25],
    },

    {
      p: 'tow_floors',
      at: [0, 4.25, 0.5],
      o: { ...body, win: 2.75, apart: 4.1, on: 'back', life: 'both', cornice: 0.8, out: 0.45 },
    },
    { p: 'tow_floors', at: [0, 4.25, 0.5], o: { ...body, win: 2.5, apart: 5, on: 'sides' } },
    {
      p: 'tow_floors',
      at: [0, 4.25, 0.5],
      o: { ...body, win: 2.25, apart: 3, on: 'front', gap: 6, life: 'boxes' },
    },
    {
      p: 'tow_balconies',
      at: [0, 4.25, -7.5],
      o: { w: 4.75, floors: 8, out: 1.6, skin: 'accent', walls: 'trim', door: 3.5, plants: 3 },
    },

    // The greenhouse, a walk and a hedge round it.
    { p: 'green_edge', at: [0, 28.25, 0.5], o: { w: 13.5, d: 16, h: 0.75, wide: 0.5 } },
    {
      p: 'glasshouse',
      at: [0, 28.25, 0.75],
      o: { w: 10, d: 12.5, base: 0.75, h: 3, rise: 3.5, panes: 4, door: true, skin: 'trim' },
    },

    { p: 'hedge', at: [6, 0, -11.25], o: { w: 3.5, h: 0.75 } },
    { p: 'hedge', at: [-6, 0, -11.25], o: { w: 3.5, h: 0.75 } },
    { p: 'tree_spot', at: [4.5, 0, 10.5] },
    { p: 'tree_spot', at: [-4.5, 0, 10.5] },
  ],
};
export default recipe;
