import type { Recipe } from '../kit/recipe';

/**
 * The gene lab: the twisted ladder everybody is built from lies along its roof, rungs in four colours.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I222-3',
  name: 'Gene lab',
  w: 24,
  d: 24,
  paint: {
    wall: 'white',
    wall_alt: 'white',
    roof: 'steel',
    accent: 'poppy',
    awning: 'leaf',
    sign: 'blue',
    door: 'navy',
    metal: 'navy',
    wood: 'marigold',
    shop_glass: 'lagoon',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, 9.75], o: { w: 24, d: 4.5, of: 'asphalt', layer: 1 } },

    // Two floors, round at both ends like the pill it might become.
    { p: 'block', at: [0, 0, 0], o: { w: 22, d: 13, h: 7.5, corner: 'round', r: 5.5 } },
    { p: 'parapet', at: [0, 7.5, 0], o: { w: 22, d: 13, h: 0.6, corner: 'round', r: 5.5 } },
    { p: 'tech_helix', at: [0, 7.6, 0], o: { l: 20, r: 3, up: 1, turns: 1.5, n: 14, thick: 0.5 } },

    { p: 'ribbon', at: [0, 4.5, -6.5], o: { w: 10, h: 1.75, runs: 4, frame: 'deep' } },
    { p: 'door', at: [0, 0.05, -6.5], o: { w: 3, h: 3.25, leaves: 2, glass: 'full' } },
    { p: 'window', at: [3.6, 1, -6.5], o: { w: 2.5, h: 2.25, frame: 'deep' } },
    { p: 'window', at: [-3.6, 1, -6.5], o: { w: 2.5, h: 2.25, frame: 'deep' } },
    { p: 'window', at: [11, 1, 0], turn: 6, o: { w: 1.75, h: 2.25, frame: 'deep' }, up: [2, 3.5] },
    { p: 'window', at: [-11, 1, 0], turn: 2, o: { w: 1.75, h: 2.25, frame: 'deep' }, up: [2, 3.5] },
    { p: 'window', at: [0, 4.5, 6.5], turn: 4, o: { w: 2.5, h: 1.75, frame: 'deep' }, row: [3, 3.4] },
    { p: 'roll_door', at: [2.5, 0.05, 6.5], turn: 4, o: { w: 4, h: 3.5, ribs: 5 } },
    { p: 'window', at: [-2.75, 1, 6.5], turn: 4, o: { w: 2.5, h: 2.25, frame: 'deep' } },

    // A garden in rings round the way in.
    { p: 'ground', at: [0, 0, -9.25], o: { w: 4, d: 5.5, of: 'paving', layer: 1 } },
    { p: 'hedge', at: [7, 0, -10], o: { w: 7, d: 1.25, h: 0.9 } },
    { p: 'hedge', at: [-7, 0, -10], o: { w: 7, d: 1.25, h: 0.9 } },
    { p: 'tree_spot', at: [10, 0, -7.5] },
    { p: 'tree_spot', at: [-10, 0, -7.5] },
  ],
};
export default recipe;
