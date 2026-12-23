import type { Recipe } from '../kit/recipe';

/** The winter garden: a slender ivory tower with a great glass dome on top, glowing over the roofs. */
const cut = { plan: 'cut', r: 2.5 };

const recipe: Recipe = {
  v: 1,
  id: 'R222-3',
  name: 'Winter garden dome',
  w: 16,
  d: 24,
  paint: { wall: 'white', accent: 'verdigris', awning: 'green', door: 'teal', sign: 'yellow' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -9.5], o: { w: 6, d: 5, of: 'paving', layer: 1 } },

    {
      p: 'tow_floors',
      at: [0, 0, 0.5],
      o: {
        ...cut,
        w: 14,
        d: 15,
        floors: 1,
        storey: 5,
        win: 2.25,
        high: 3,
        sill: 0.75,
        apart: 3.25,
        gap: 5,
        skin: 'trim',
        bars: 'cross',
        cornice: 0.6,
      },
    },
    {
      p: 'shopfront',
      at: [0, 0.1, -7],
      o: { w: 4.5, h: 3.5, panes: 2, door: 'middle', base: 0.25, skin: 'door' },
    },
    { p: 'canopy', at: [0, 3.75, -7], o: { w: 5, out: 2, h: 0.5, skin: 'accent' } },

    {
      p: 'tow_floors',
      at: [0, 5, 0.5],
      o: {
        ...cut,
        w: 13,
        d: 14,
        floors: 11,
        win: 2,
        high: 1.75,
        sill: 0.7,
        apart: 3,
        bars: 'middle',
        frame: 'none',
        on: 'not_front',
        cornice: 1,
        out: 0.6,
        edge: 'hedge',
      },
    },
    {
      p: 'tow_balconies',
      at: [0, 5, -6.5],
      o: {
        w: 3.25,
        bays: 2,
        floors: 10,
        out: 1.25,
        skin: 'accent',
        walls: 'trim',
        wall: 0.5,
        door: 2.25,
        plants: 4,
      },
    },

    // The garden: the dome, and what grows round it.
    { p: 'tow_glass_dome', at: [0, 38, 0.5], o: { r: 5.75, h: 7.5, drum: 2, sides: 10 } },

    { p: 'hedge', at: [5.5, 0, -11.25], o: { w: 4.5, h: 0.75 } },
    { p: 'hedge', at: [-5.5, 0, -11.25], o: { w: 4.5, h: 0.75 } },
    { p: 'tree_spot', at: [5.5, 0, 10.5] },
    { p: 'tree_spot', at: [-5.5, 0, 10.5] },
  ],
};
export default recipe;
