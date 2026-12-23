import type { Recipe, Use } from '../kit/recipe';

/** A pool in the sky: two white towers, and a boat of a deck across both their tops with a pool the length of it. */
const tower = { w: 7, d: 12, floors: 14, high: 1.75, sill: 0.7, bars: 'none' };
const side = (s: number): Use[] => [
  { p: 'tow_floors', at: [s * 7, 4.75, 0.5], o: { ...tower, win: 2.25, apart: 3.25, on: 'back' } },
  { p: 'tow_floors', at: [s * 7, 4.75, 0.5], o: { ...tower, win: 2.25, apart: 3.75, on: 'sides' } },
  {
    p: 'tow_balconies',
    at: [s * 7, 4.75, -5.5],
    o: {
      w: 5.5,
      floors: 13,
      out: 1.25,
      skin: 'accent',
      walls: 'trim',
      wall: 0.5,
      door: 4,
      plants: 6,
    },
  },
];

const recipe: Recipe = {
  v: 1,
  id: 'R222-4',
  name: 'Pool in the sky',
  w: 24,
  d: 24,
  paint: { wall: 'white', accent: 'larch', awning: 'blue', door: 'teal', wood: 'larch' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -9.5], o: { w: 9, d: 5, of: 'paving', layer: 1 } },

    {
      p: 'tow_floors',
      at: [0, 0, 0.5],
      o: {
        w: 21,
        d: 15,
        floors: 1,
        storey: 4.75,
        win: 2.75,
        high: 3,
        sill: 0.75,
        apart: 4.25,
        gap: 7,
        skin: 'trim',
        bars: 'middle',
        top: 'grass',
        edge: 'hedge',
      },
    },
    {
      p: 'shopfront',
      at: [0, 0.1, -7],
      o: { w: 6, h: 3.5, panes: 2, door: 'middle', base: 0.25, skin: 'door' },
    },
    { p: 'canopy', at: [0, 3.75, -7], o: { w: 7, out: 2.5, h: 0.5, skin: 'accent' } },

    ...side(1),
    ...side(-1),

    // The deck, and a garden between the towers' feet.
    { p: 'tow_deck', at: [0, 46.75, 0.5], o: { w: 23.75, d: 14, h: 2, point: 4 } },
    { p: 'parasol', at: [8, 48.75, 3.5], o: { r: 1.5, skin: 'awning' } },
    { p: 'parasol', at: [-8, 48.75, 3.5], o: { r: 1.5, skin: 'awning' } },
    { p: 'topiary', at: [0, 4.75, -1.5], o: { shape: 'ball', r: 1.25, h: 3.25, box: false } },
    { p: 'topiary', at: [0.75, 4.75, 3], o: { shape: 'ball', r: 1.5, h: 4, box: false } },

    { p: 'hedge', at: [8.25, 0, -11.25], o: { w: 6.5, h: 0.75 } },
    { p: 'hedge', at: [-8.25, 0, -11.25], o: { w: 6.5, h: 0.75 } },
    { p: 'tree_spot', at: [-9.75, 0, 10.5] },
    { p: 'tree_spot', at: [9.75, 0, 10.5] },
  ],
};
export default recipe;
