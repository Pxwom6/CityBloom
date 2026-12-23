import type { Recipe } from '../kit/recipe';

/** The organ-pipe music hall: a front of great brass pipes, tallest in the middle, standing on the doors. */
const recipe: Recipe = {
  v: 1,
  id: 'C113-4',
  name: 'Organ-pipe music hall',
  w: 24,
  d: 24,
  paint: {
    wall: 'periwinkle',
    wall_alt: 'cream',
    accent: 'navy',
    awning: 'red',
    sign: 'yellow',
    roof: 'slate',
    door: 'tomato',
    metal: 'sunflower',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'paving' } },

    // The foyer, doors all the way along it.
    { p: 'block', at: [0, 0, -7], o: { w: 22.5, d: 6.5, h: 4.5, skin: 'wall_alt', top: 'paving' } },
    {
      p: 'door',
      at: [0, 0.25, -10.25],
      o: { w: 2.5, h: 3.25, top: 'round', glass: 'full', leaves: 2 },
      row: [3, 3.5],
    },
    {
      p: 'window',
      at: [0, 0.75, -10.25],
      o: { w: 2.25, h: 2.75, top: 'round', frame: 'moulded' },
      row: [2, 13.5],
    },
    {
      p: 'window',
      at: [0, 0.75, -10.25],
      o: { w: 2.25, h: 2.75, top: 'round', frame: 'moulded' },
      row: [2, 19.5],
    },
    { p: 'stairs', at: [0, 0, -10.25], o: { w: 11, n: 2, rise: 0.25 } },
    { p: 'hs_rim', at: [0, 4.1, -7], o: { w: 22.5, d: 6.5, h: 0.9, out: 0.4, sunk: 0.5 } },

    // The hall, its round roof running back, and the pipes before it.
    { p: 'block', at: [0, 4.5, -7.25], o: { w: 18.5, d: 3, h: 9.75, top: 'paving' } },
    { p: 'hs_crest', at: [0, 14.25, -7.25], o: { w: 18.5, h: 4.75, base: 0.5, d: 3, shape: 'arch' } },
    { p: 'hs_organ_pipes', at: [0, 4.5, -8.75], o: { w: 16.5, n: 13, low: 6.5, high: 13.5, shape: 'peak' } },
    { p: 'block', at: [0, 0, 2.25], o: { w: 20.5, d: 16, h: 11 } },
    {
      p: 'house_roof',
      at: [0, 11, 2.25],
      o: { shape: 'arch', w: 16, d: 16, rise: 4.5, eave: 0, verge: 0, thick: 0.4, courses: 0 },
    },
    { p: 'hs_finials', at: [0, 14.25, -8.25], o: { w: 18, n: 2, size: 1.5, style: 'ball', skin: 'metal' } },

    // The sides and the back.
    {
      p: 'window',
      at: [10.25, 1.5, 3],
      turn: 6,
      o: { w: 2, h: 7, top: 'round', frame: 'flat' },
      row: [4, 3.75],
    },
    {
      p: 'window',
      at: [-10.25, 1.5, 3],
      turn: 2,
      o: { w: 2, h: 7, top: 'round', frame: 'flat' },
      row: [4, 3.75],
    },
    { p: 'roll_door', at: [4, 0.05, 10.25], turn: 4, o: { w: 4, h: 4, ribs: 4 } },
    { p: 'door', at: [-3, 0.1, 10.25], turn: 4, o: { w: 1.5, h: 2.25 } },
    { p: 'window', at: [0, 6.5, 10.25], turn: 4, o: { w: 2, h: 2, frame: 'flat' }, row: [4, 4.5] },
    { p: 'topiary', at: [0, 0, -11], o: { shape: 'cone', r: 0.5, h: 2 }, row: [2, 13.5] },
  ],
};
export default recipe;
