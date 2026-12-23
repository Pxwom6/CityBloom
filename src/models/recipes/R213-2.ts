import type { Recipe } from '../kit/recipe';

/** A slanting glass top: a slim tower cut off on a slope, and the slope one great window. */
const body = { w: 13.5, d: 15, floors: 21, high: 1.75, sill: 0.7 };

const recipe: Recipe = {
  v: 1,
  id: 'R213-2',
  name: 'Slanting glass top',
  w: 16,
  d: 24,
  paint: { wall: 'periwinkle', accent: 'marigold', awning: 'blue', door: 'navy' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -9.75], o: { w: 6, d: 4.5, of: 'paving', layer: 1 } },

    {
      p: 'tow_floors',
      at: [0, 0, 0.5],
      o: {
        w: 14.25,
        d: 15.75,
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
      at: [0, 0.1, -7.4],
      o: { w: 5, h: 3.25, panes: 2, door: 'middle', base: 0.25, skin: 'door' },
    },
    { p: 'canopy', at: [0, 3.5, -7.4], o: { w: 5.5, out: 2, h: 0.5, skin: 'accent' } },
    { p: 'window', at: [4.75, 0.75, -7.4], o: { w: 2.25, h: 2.5, bars: 'middle' } },
    { p: 'window', at: [-4.75, 0.75, -7.4], o: { w: 2.25, h: 2.5, bars: 'middle' } },
    { p: 'window', at: [0, 0.9, 8.4], turn: 4, o: { w: 2.25, h: 2.25, frame: 'flat' }, row: [3, 4] },

    // Twenty-one storeys: balconies up the middle of the front, windows in pale strips on every side.
    {
      p: 'tow_floors',
      at: [0, 4.5, 0.5],
      o: { ...body, win: 1.75, apart: 3.25, on: 'not_front', frame: 'strip', cornice: 0.7 },
    },
    {
      p: 'tow_floors',
      at: [0, 4.5, 0.5],
      o: { ...body, win: 1.75, apart: 3.25, on: 'front', frame: 'strip', gap: 7 },
    },
    {
      p: 'tow_balconies',
      at: [0, 4.5, -7],
      o: { w: 5, floors: 21, out: 1.4, skin: 'accent', walls: 'trim', door: 3.5, plants: 5 },
    },

    {
      p: 'tow_slant',
      at: [0, 67.5, 0.5],
      o: { w: 13.5, d: 15, rise: 11, high: 2.5, slope: 'glass', across: 3, up: 4 },
    },
    { p: 'round_window', at: [0, 73, 8], turn: 4, o: { r: 2.5, bars: 'cross' } },

    { p: 'hedge', at: [5.5, 0, -11.25], o: { w: 4.5, h: 0.75 } },
    { p: 'hedge', at: [-5.5, 0, -11.25], o: { w: 4.5, h: 0.75 } },
    { p: 'tree_spot', at: [5.5, 0, 10.5] },
    { p: 'tree_spot', at: [-5.5, 0, 10.5] },
  ],
};
export default recipe;
