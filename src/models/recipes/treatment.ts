import type { Recipe } from '../kit/recipe';

/** The bubble-bath works: muck goes in one round pool, up to its neck in suds in the next, and comes out clear. */
const recipe: Recipe = {
  v: 1,
  id: 'treatment',
  name: 'Bubble-bath works',
  w: 32,
  d: 32,
  paint: {
    wall: 'ivory',
    wall_alt: 'mist',
    roof: 'verdigris',
    trim: 'snow',
    wood: 'walnut',
    awning: 'teal',
    accent: 'teal',
    sign: 'sunflower',
    door: 'teal',
    metal: 'sky',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 32, d: 32, of: 'grass' } },
    { p: 'ground', at: [9.5, 0, -14.25], o: { w: 3, d: 3.5, of: 'paving', layer: 1 } },
    // What comes in, what is done to it, and what goes out.
    { p: 'util_wash_pool', at: [9, 0, 7.75], o: { r: 6.25, h: 1.5, holds: 'muck' } },
    {
      p: 'util_wash_pool',
      at: [-6.5, 0, 7.25],
      o: { r: 8.25, h: 2.5, holds: 'suds', arm: false, suds: 16, hoops: 1 },
    },
    { p: 'util_wash_pool', at: [-7, 0, -8.5], o: { r: 6.75, h: 1.25 } },
    {
      p: 'util_giant_tap',
      at: [1, 0, 12.25],
      turn: 2,
      o: { h: 9, basin: 0, skin: 'metal', handle: 'awning' },
    },
    { p: 'civ_duck', at: [-10, 0.9, -10.5], turn: 1, o: { s: 3.5 } },
    { p: 'civ_duck', at: [-3.75, 0.9, -7.25], turn: 7, o: { s: 2 } },
    { p: 'util_gull', at: [12.5, 2.35, 9.75], turn: 3, o: { s: 2.25 } },
    { p: 'util_lodge', at: [8.75, 0, -8.75], o: { w: 8, d: 6.5, h: 3.75, rise: 3, windows: 3 } },
    { p: 'civ_flag', at: [13.75, 0.1, -14.25], o: { h: 8, w: 2.25 } },
  ],
};
export default recipe;
