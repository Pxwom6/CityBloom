import type { Recipe } from '../kit/recipe';

/**
 * The submarine yard: a little submarine waits in its pool for the next trip down, and another hall for the next one.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I023',
  name: 'Submarine yard',
  w: 24,
  d: 24,
  paint: {
    wall: 'white',
    wall_alt: 'navy',
    roof: 'lagoon',
    accent: 'sunflower',
    awning: 'red',
    sign: 'yellow',
    door: 'navy',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'paving' } },
    { p: 'ground', at: [-1, 0, -5.5], o: { w: 20, d: 9, of: 'water', layer: 1 } },
    { p: 'work_submarine', at: [-1, 0.1, -5.5], o: { l: 17, r: 3, deep: 1.25, skin: 'accent' } },
    { p: 'low_wall', at: [-1, 0, -10.25], o: { w: 21 } },
    // The hall.
    { p: 'block', at: [0, 0, 5.5], o: { w: 21, d: 10, h: 6 } },
    {
      p: 'fac_shed_roof',
      at: [0, 6, 5.5],
      turn: 2,
      o: { shape: 'arch', w: 10, d: 21, rise: 3, eave: 0.2, verge: 0.4, seams: 6 },
    },
    { p: 'roll_door', at: [-3.5, 0.05, 0.5], o: { w: 8, h: 5.25, ribs: 6 } },
    { p: 'door', at: [3.25, 0.05, 0.5], o: { w: 2, h: 3, leaves: 2, glass: 'full' } },
    { p: 'ribbon', at: [7, 0.75, 0.5], o: { w: 4.5, h: 3, runs: 2, frame: 'thin', role: 'shop_glass' } },
    { p: 'fac_fan_window', at: [10.5, 5.5, 5.5], turn: 6, o: { w: 6, foot: 0 } },
    { p: 'fac_fan_window', at: [-10.5, 5.5, 5.5], turn: 2, o: { w: 6, foot: 0 } },
    { p: 'ribbon', at: [10.5, 1.5, 5.5], turn: 6, o: { w: 7, h: 2, runs: 3, frame: 'thin' } },
    { p: 'ribbon', at: [-10.5, 1.5, 5.5], turn: 2, o: { w: 7, h: 2, runs: 3, frame: 'thin' } },
    { p: 'roll_door', at: [4, 0.05, 10.5], turn: 4, o: { w: 4.5, h: 4.25, ribs: 5 } },
    { p: 'ribbon', at: [-4, 1.5, 10.5], turn: 4, o: { w: 7, h: 2, runs: 3, frame: 'thin' } },
  ],
};
export default recipe;
