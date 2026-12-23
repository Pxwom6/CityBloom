import type { Recipe } from '../kit/recipe';

/** The television works: a set from long ago on its four legs, rabbit ears and all, pleased to see you day and night. */
const recipe: Recipe = {
  v: 1,
  id: 'I121-2',
  name: 'Television works',
  w: 16,
  d: 24,
  paint: {
    wall: 'white',
    wall_alt: 'lagoon',
    roof: 'slate',
    accent: 'sunflower',
    awning: 'teal',
    sign: 'yellow',
    door: 'teal',
    metal: 'navy',
    wood: 'larch',
    shop_glass: 'pool',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'asphalt' } },
    { p: 'block', at: [0, 0, 1.5], o: { w: 14.5, d: 17.5, h: 4.25, skin: 'wall_alt', top: 'paving' } },
    { p: 'again_television', at: [0, 4.2, -1], o: { w: 13.5, d: 10.5, h: 10, legs: 1.25, aerial: 6 } },
    { p: 'door', at: [0, 0.05, -7.25], o: { w: 2.25, h: 3, leaves: 2, glass: 'full' } },
    { p: 'ribbon', at: [4.5, 0.9, -7.25], o: { w: 4, h: 2.25, runs: 2, frame: 'thin' } },
    { p: 'ribbon', at: [-4.5, 0.9, -7.25], o: { w: 4, h: 2.25, runs: 2, frame: 'thin' } },
    { p: 'window', at: [7.25, 1, 1.5], turn: 6, o: { w: 2.5, h: 2, frame: 'deep' }, row: [4, 4] },
    { p: 'window', at: [-7.25, 1, 1.5], turn: 2, o: { w: 2.5, h: 2, frame: 'deep' }, row: [4, 4] },
    { p: 'solar_panel', at: [0, 4.3, 7.25], o: { w: 11, d: 3 } },
    { p: 'roll_door', at: [3, 0.05, 10.25], turn: 4, o: { w: 3.5, h: 3.25, ribs: 4 } },
    { p: 'window', at: [-3, 1, 10.25], turn: 4, o: { w: 2.5, h: 2, frame: 'deep' }, row: [2, 3.25] },
    { p: 'hedge', at: [0, 0, -10.5], o: { w: 4.5, d: 1, h: 0.75 }, row: [2, 9.5] },
  ],
};
export default recipe;
