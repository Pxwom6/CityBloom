import type { Recipe } from '../kit/recipe';

/** The drum-cornered office: a round tower on the corner, turning the street, with a lantern of glass on its head. */
const recipe: Recipe = {
  v: 1,
  id: 'C112',
  name: 'Drum-cornered office',
  w: 16,
  d: 24,
  paint: {
    wall: 'brick',
    wall_alt: 'cream',
    accent: 'navy',
    awning: 'blue',
    sign: 'yellow',
    roof: 'slate',
    door: 'navy',
    metal: 'verdigris',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'paving' } },

    // The street wing and its shops.
    { p: 'block', at: [-1.5, 0, 0], o: { w: 12, d: 18.5, h: 4.25, skin: 'wall_alt' } },
    {
      p: 'shopfront',
      at: [-3.5, 0.1, -9.25],
      o: { w: 7.25, h: 3.25, panes: 3, door: 'middle', skin: 'accent' },
    },
    { p: 'awning', at: [-3.5, 4.05, -9.35], o: { w: 7.5, out: 1.25, stripes: 7, edge: 0.3 } },
    { p: 'block', at: [-1.5, 4.25, 0], o: { w: 12, d: 18.5, h: 10.25, top: 'paving' } },
    { p: 'ribbon', at: [-3.5, 5.25, -9.25], o: { w: 7, h: 2, runs: 2, frame: 'moulded' }, up: [3, 3.25] },
    { p: 'hs_rim', at: [-1.5, 13.85, 0], o: { w: 12, d: 18.5, h: 1, out: 0.3, sunk: 0.35 } },

    // The drum.
    { p: 'turret', at: [3.9, 0, -7.1], o: { r: 3.5, h: 17.25, skin: 'wall_alt' } },
    { p: 'door', at: [3.9, 0.1, -10.6], o: { w: 2, h: 3, top: 'arch', glass: 'full', leaves: 2 } },
    { p: 'window', at: [6.375, 0.75, -9.575], turn: 7, o: { w: 2, h: 2.5, frame: 'thin' } },
    { p: 'window', at: [7.4, 0.75, -7.1], turn: 6, o: { w: 2, h: 2.5, frame: 'thin' } },
    { p: 'window', at: [3.9, 5.25, -10.6], o: { w: 2, h: 2, frame: 'thin' }, up: [4, 3.05] },
    { p: 'window', at: [6.375, 5.25, -9.575], turn: 7, o: { w: 2, h: 2, frame: 'thin' }, up: [4, 3.05] },
    { p: 'window', at: [1.425, 5.25, -9.575], turn: 1, o: { w: 2, h: 2, frame: 'thin' }, up: [4, 3.05] },
    { p: 'window', at: [7.4, 5.25, -7.1], turn: 6, o: { w: 2, h: 2, frame: 'thin' }, up: [4, 3.05] },
    { p: 'lantern', at: [3.9, 17.25, -7.1], o: { r: 2.75, h: 1.75, out: 0.75, rise: 2, hat: 'metal' } },

    // The roof, the sides and the back.
    { p: 'air_unit', at: [-4, 14.5, 3], o: { w: 2.5, d: 1.5 } },
    { p: 'skylight', at: [-1.5, 14.5, -3], o: { w: 3, d: 2, h: 1 } },
    {
      p: 'window',
      at: [4.5, 5.25, 2.75],
      turn: 6,
      o: { w: 2, h: 2, frame: 'flat' },
      row: [3, 4.25],
      up: [3, 3.25],
    },
    {
      p: 'window',
      at: [-7.5, 5.25, 0],
      turn: 2,
      o: { w: 2, h: 2, frame: 'flat' },
      row: [4, 4.25],
      up: [3, 3.25],
    },
    {
      p: 'window',
      at: [-1.5, 5.25, 9.25],
      turn: 4,
      o: { w: 2, h: 2, frame: 'flat' },
      row: [3, 3.75],
      up: [3, 3.25],
    },
    { p: 'window', at: [-7.5, 0.75, 0], turn: 2, o: { w: 2.5, h: 2.5, frame: 'flat' }, row: [3, 5] },
    { p: 'door', at: [-3, 0.1, 9.25], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'roll_door', at: [1.5, 0.05, 9.25], turn: 4, o: { w: 3, h: 2.75, ribs: 2 } },
    { p: 'hedge', at: [6.5, 0, 4], turn: 2, o: { w: 9, h: 1 } },
    { p: 'tree_spot', at: [6.2, 0, 10], o: {} },
  ],
};
export default recipe;
