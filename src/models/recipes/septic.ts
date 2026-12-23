import type { Recipe } from '../kit/recipe';

/** The moon-door privy: the little house at the bottom of the garden, and the lids of the tanks buried by it. */
const recipe: Recipe = {
  v: 1,
  id: 'septic',
  name: 'Moon-door privy',
  w: 14,
  d: 14,
  paint: {
    wood: 'larch',
    roof: 'verdigris',
    trim: 'snow',
    door: 'crust',
    frame: 'snow',
    sign: 'sunflower',
    accent: 'tomato',
    metal: 'steel',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 14, d: 14, of: 'grass' } },
    { p: 'ground', at: [3.5, 0, -5], o: { w: 1.5, d: 4, of: 'paving', layer: 1 } },
    { p: 'util_privy', at: [3.5, 0, 0], o: { w: 3.75, h: 4.75, rise: 2.25 } },
    { p: 'util_tank_lid', at: [-2.75, 0, -2.5], o: { r: 2.25, hump: 0.8, vent: 2.75 } },
    { p: 'util_tank_lid', at: [-2.5, 0, 3.5], turn: 2, o: { r: 1.75, hump: 0.6, vent: 0 } },
    { p: 'util_reeds', at: [3.5, 0, 5.5], o: { w: 4, d: 1.25, h: 2.25, n: 5 } },
    { p: 'hedge', at: [-2.5, 0.1, -6.5], o: { w: 8, h: 0.75 } },
  ],
};
export default recipe;
