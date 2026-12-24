import type { Recipe } from '../kit/recipe';

/**
 * The suitcase works: its offices are a suitcase stood on end, straps, locks, handle and all, with a smaller one
 * beside it. It stands in most big cities, so it keeps to one colour and leather.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I213-2',
  name: 'Suitcase works',
  w: 24,
  d: 24,
  paint: {
    wall: 'lagoon',
    wall_alt: 'ivory',
    roof: 'slate',
    accent: 'tomato',
    awning: 'blue',
    sign: 'yellow',
    door: 'walnut',
    metal: 'sunflower',
    wood: 'walnut',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'asphalt' } },

    // The big case.
    { p: 'tech_suitcase', at: [2.5, 0, -4.25], o: { w: 17, h: 14, d: 8.5, r: 2, straps: 2 } },
    { p: 'window', at: [2.5, 4, -8.5], o: { w: 2, h: 2, frame: 'deep' }, row: [4, 2.7], up: [3, 3] },
    { p: 'door', at: [2.5, 0.05, -8.5], o: { w: 2.75, h: 3, leaves: 2, glass: 'full' } },
    { p: 'window', at: [2.5, 1, -8.5], o: { w: 2, h: 2, frame: 'deep' }, row: [2, 8.1] },
    {
      p: 'window',
      at: [11, 4, -4.25],
      turn: 6,
      o: { w: 2, h: 2, frame: 'deep' },
      row: [2, 4.25],
      up: [3, 3],
    },
    {
      p: 'window',
      at: [-6, 7, -4.25],
      turn: 2,
      o: { w: 2, h: 2, frame: 'deep' },
      row: [2, 4.25],
      up: [2, 3],
    },
    { p: 'window', at: [2.5, 7, 0], turn: 4, o: { w: 2, h: 2, frame: 'deep' }, row: [4, 2.7], up: [2, 3] },

    // The hall behind.
    { p: 'block', at: [0, 0, 5], o: { w: 21, d: 10, h: 5.5, skin: 'wall_alt' } },
    { p: 'parapet', at: [0, 5.5, 5], o: { w: 21, d: 10, h: 0.6, skin: 'wall_alt' } },
    { p: 'skylight', at: [0, 5.6, 5.25], o: { w: 2, d: 4, h: 1 }, row: [4, 4.75] },
    { p: 'roll_door', at: [-8.5, 0.05, 0], o: { w: 3.5, h: 3.75, ribs: 5 } },
    { p: 'window', at: [10.5, 1.5, 6], turn: 6, o: { w: 2.5, h: 2.25, frame: 'deep' }, row: [2, 3.5] },
    { p: 'window', at: [-10.5, 1.5, 5], turn: 2, o: { w: 2.5, h: 2.25, frame: 'deep' }, row: [3, 3.25] },
    { p: 'dock', at: [4, 0, 10], turn: 4, o: { w: 9.5, out: 1.5, h: 1 } },
    { p: 'roll_door', at: [4, 1, 10], turn: 4, o: { w: 3, h: 3.25, ribs: 4 }, row: [2, 4.25] },
    { p: 'window', at: [-5.5, 1.5, 10], turn: 4, o: { w: 2.5, h: 2.25, frame: 'deep' }, row: [2, 3.5] },

    // And one to match.
    {
      p: 'tech_suitcase',
      at: [-9, 0, -7],
      turn: 1,
      o: { w: 4.5, h: 4, d: 2, r: 0.75, straps: 2, skin: 'accent', leather: 'trim' },
    },
  ],
};
export default recipe;
