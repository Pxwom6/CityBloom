import type { Recipe } from '../kit/recipe';

/**
 * The wind tunnel: a fan as tall as a house blows down a tube the length of the lot, and a kite flies at the far
 * end of it.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I221-2',
  name: 'Wind tunnel',
  w: 24,
  d: 24,
  paint: {
    wall: 'white',
    wall_alt: 'white',
    roof: 'steel',
    accent: 'marigold',
    awning: 'navy',
    sign: 'blue',
    door: 'navy',
    metal: 'gunmetal',
    wood: 'larch',
    shop_glass: 'lagoon',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'grass' } },
    { p: 'ground', at: [4, 0, 0], o: { w: 13, d: 24, of: 'paving', layer: 1 } },

    { p: 'tech_wind_tunnel', at: [4.25, 0, -0.5], o: { l: 21, r: 5.75, up: 0.75, blades: 6, seen: true } },

    // The control rooms beside it.
    { p: 'block', at: [-6.5, 0, 1.5], o: { w: 8, d: 16, h: 6, corner: 'round', which: 'right', r: 2 } },
    { p: 'parapet', at: [-6.5, 6, 1.5], o: { w: 8, d: 16, h: 0.6, corner: 'round', which: 'right', r: 2 } },
    { p: 'solar_panel', at: [-6.5, 6.1, 3], o: { w: 5.5, d: 2.75, tilt: 1 } },
    { p: 'solar_panel', at: [-6.5, 6.1, 6.25], o: { w: 5.5, d: 2.75, tilt: 1 } },
    { p: 'door', at: [-4.25, 0.05, -6.5], o: { w: 2.25, h: 3, leaves: 2, glass: 'full' } },
    { p: 'window', at: [-7, 1.25, -6.5], o: { w: 2, h: 3.25, frame: 'deep' } },
    { p: 'window', at: [-10.5, 1.25, 1.5], turn: 2, o: { w: 2.5, h: 3.25, frame: 'deep' }, row: [4, 3] },
    { p: 'window', at: [-9.1, 1.5, 9.5], turn: 4, o: { w: 1.75, h: 2.5, frame: 'deep' } },
    { p: 'roll_door', at: [-5.5, 0.05, 9.5], turn: 4, o: { w: 3.5, h: 3.75, ribs: 5 } },

    { p: 'tech_kite', at: [-6.5, 6.1, -2.75], o: { s: 3.75, up: 7, z: 4 } },
    { p: 'hedge', at: [-7, 0, -10.25], o: { w: 7.5, d: 1, h: 0.75 } },
    { p: 'tree_spot', at: [-9.5, 0, -8.5] },
  ],
};
export default recipe;
