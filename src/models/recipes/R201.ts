import type { Recipe, Use } from '../kit/recipe';

/** Old brick with water tanks: ten storeys under a great pale cornice, and two wooden tanks in pointed hats. */
const brackets = { w: 3.5, drop: 0.75, out: 0.8, n: 3 };
const body = { w: 14, d: 17, floors: 9, win: 2.5, high: 1.8, sill: 0.7, bars: 'middle' };
const pots = { w: 4.25, d: 0.75, h: 0.5, tall: 0.5, skin: 'accent' };
const arch = { w: 1.75, h: 2.5, top: 'arch' };
const side = (x: number, turn: number): Use => ({
  p: 'icing',
  at: [x, 30.6, 1],
  turn,
  o: { ...brackets, w: 4.25 },
  row: [4, 4.25],
});

const recipe: Recipe = {
  v: 1,
  id: 'R201',
  name: 'Old brick with water tanks',
  w: 16,
  d: 24,
  paint: {
    wall: 'brick',
    accent: 'sunflower',
    awning: 'green',
    door: 'teal',
    wood: 'larch',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -10], o: { w: 16, d: 4, of: 'paving', layer: 1 } },

    // A pale stone foot with arched windows, and the way in under a striped awning.
    {
      p: 'tow_floors',
      at: [0, 0, 1],
      o: {
        w: 14.5,
        d: 17.5,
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
    { p: 'door', at: [0, 0.1, -7.75], o: { w: 2.25, h: 3, leaves: 2, glass: 'full', top: 'arch' } },
    { p: 'awning', at: [0, 3.8, -7.85], o: { w: 3.75, out: 2, drop: 0.75, stripes: 5, edge: 0.4 } },
    { p: 'window', at: [4.6, 0.75, -7.75], o: arch, row: [2, 2.6] },
    { p: 'window', at: [-4.6, 0.75, -7.75], o: arch, row: [2, 2.6] },
    { p: 'window', at: [0, 0.9, 9.75], turn: 4, o: { w: 2.5, h: 2, frame: 'thin' }, row: [3, 4.5] },
    { p: 'planter', at: [4.6, 0, -8.35], o: pots },
    { p: 'planter', at: [-4.6, 0, -8.35], o: pots },

    // Nine storeys of brick, with flowers on some of the sills.
    { p: 'tow_floors', at: [0, 4.25, 1], o: { ...body, apart: 4.25, on: 'ends', life: 'both' } },
    { p: 'tow_floors', at: [0, 4.25, 1], o: { ...body, win: 2, apart: 5, on: 'sides' } },

    // The cornice on its brackets.
    { p: 'icing', at: [0, 30.6, -7.5], o: brackets, row: [4, 3.5] },
    { p: 'icing', at: [0, 30.6, 9.5], turn: 4, o: brackets, row: [4, 3.5] },
    side(7, 6),
    side(-7, 2),
    { p: 'band', at: [0, 30.6, 1], o: { w: 14, d: 17, style: 'cornice', h: 1.25, out: 0.95 } },

    // The roof: two tanks, a stair house and a line of washing.
    { p: 'tow_tank', at: [2.75, 31.25, -2.75], o: { r: 2.75, h: 4, legs: 2.25, sides: 8 } },
    { p: 'tow_tank', at: [-3.25, 31.25, 5], o: { r: 2, h: 3, legs: 1.5, sides: 6 } },
    { p: 'block', at: [-3.75, 31.25, -3], o: { w: 3.5, d: 3.5, h: 2.5, skin: 'wall' } },
    { p: 'lean_roof', at: [-3.75, 33.75, -3], o: { w: 3.5, d: 3.5, rise: 0.75, gables: 'wall', courses: 1 } },
    { p: 'washing', at: [3, 31.25, 4.5], o: { w: 5, h: 2, n: 5 } },

    { p: 'tree_spot', at: [-5.5, 0, 11] },
    { p: 'tree_spot', at: [5.5, 0, 11] },
  ],
};
export default recipe;
