import type { Recipe } from '../kit/recipe';

/**
 * The gyroscope lab: a round building with a gyroscope on it as big as a house, its wheel in rings within rings.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I223-3',
  name: 'Gyroscope lab',
  w: 24,
  d: 24,
  paint: {
    wall: 'white',
    wall_alt: 'white',
    roof: 'steel',
    accent: 'navy',
    awning: 'navy',
    sign: 'blue',
    door: 'navy',
    metal: 'gunmetal',
    wood: 'marigold',
    shop_glass: 'lagoon',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, 9.75], o: { w: 24, d: 4.5, of: 'asphalt', layer: 1 } },

    // Two round floors, the upper one all glass.
    { p: 'turret', at: [1, 0, -2.5], o: { r: 8, h: 4.75, sides: 8, skin: 'wall' } },
    { p: 'turret_band', at: [1, 4.5, -2.5], o: { r: 8, h: 0.5, out: 0.3, sides: 8 } },
    { p: 'turret', at: [1, 4.75, -2.5], o: { r: 6, h: 3, sides: 8, skin: 'wall' } },
    { p: 'turret_band', at: [1, 7.5, -2.5], o: { r: 6, h: 0.5, out: 0.5, sides: 8 } },
    {
      p: 'tech_gyroscope',
      at: [1, 7.9, -2.5],
      o: { r: 6, foot: 1.5, second: 'wood', wheel: 'accent', seen: true },
    },

    { p: 'door', at: [1, 0.05, -10.5], o: { w: 3, h: 3.25, leaves: 2, glass: 'full' } },
    { p: 'window', at: [6.65, 1.25, -8.15], turn: 7, o: { w: 2.5, h: 2.25, frame: 'deep' } },
    { p: 'window', at: [-4.65, 1.25, -8.15], turn: 1, o: { w: 2.5, h: 2.25, frame: 'deep' } },
    { p: 'window', at: [9, 1.25, -2.5], turn: 6, o: { w: 2.5, h: 2.25, frame: 'deep' } },
    { p: 'window', at: [-7, 1.25, -2.5], turn: 2, o: { w: 2.5, h: 2.25, frame: 'deep' } },
    { p: 'ribbon', at: [1, 5.25, -8.5], o: { w: 4, h: 1.75, runs: 2, frame: 'deep' } },
    { p: 'window', at: [7, 5.25, -2.5], turn: 6, o: { w: 2.5, h: 1.75, frame: 'deep' } },
    { p: 'window', at: [5.25, 5.25, -6.75], turn: 7, o: { w: 2.5, h: 1.75, frame: 'deep' } },
    { p: 'window', at: [-3.25, 5.25, -6.75], turn: 1, o: { w: 2.5, h: 1.75, frame: 'deep' } },
    { p: 'window', at: [-5, 5.25, -2.5], turn: 2, o: { w: 2.5, h: 1.75, frame: 'deep' } },

    // Workshops behind.
    { p: 'block', at: [-1, 0, 5], o: { w: 19, d: 6.5, h: 4 } },
    { p: 'parapet', at: [-1, 4, 5], o: { w: 19, d: 6.5, h: 0.6 } },
    { p: 'roll_door', at: [4, 0.05, 8.25], turn: 4, o: { w: 4, h: 3.25, ribs: 5 } },
    { p: 'window', at: [-4.5, 1.25, 8.25], turn: 4, o: { w: 2.5, h: 2, frame: 'deep' }, row: [3, 3.5] },
    { p: 'window', at: [-10.5, 1.25, 5], turn: 2, o: { w: 2.5, h: 2, frame: 'deep' } },

    { p: 'hedge', at: [-8, 0, -10.5], o: { w: 6, d: 1.25, h: 0.9 } },
    { p: 'tree_spot', at: [-9.5, 0, -7] },
    { p: 'tree_spot', at: [10.25, 0, -9.5] },
  ],
};
export default recipe;
