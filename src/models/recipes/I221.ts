import type { Recipe } from '../kit/recipe';

/**
 * The computer works: a laptop left open on a lawn. The keys are its roof, and the screen lights up at night with
 * three windows on it and an arrow.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I221',
  name: 'Computer works',
  w: 24,
  d: 24,
  paint: {
    wall: 'white',
    wall_alt: 'white',
    roof: 'steel',
    accent: 'coral',
    awning: 'leaf',
    sign: 'marigold',
    door: 'navy',
    metal: 'gunmetal',
    wood: 'larch',
    shop_glass: 'lagoon',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, 9.5], o: { w: 24, d: 5, of: 'asphalt', layer: 1 } },
    { p: 'ground', at: [0, 0, -10.75], o: { w: 5, d: 2.5, of: 'paving', layer: 1 } },

    // The keys, over the workshops.
    { p: 'block', at: [0, 0, -2.5], o: { w: 20, d: 14, h: 4.5, corner: 'round', which: 'front', r: 1.5 } },
    { p: 'tech_laptop_keys', at: [0, 4.5, -2.5], o: { w: 21, d: 14.5, rows: 4, n: 9 } },
    { p: 'ribbon', at: [6, 1.25, -9.5], o: { w: 5.5, h: 2, runs: 3, frame: 'deep' } },
    { p: 'ribbon', at: [-6, 1.25, -9.5], o: { w: 5.5, h: 2, runs: 3, frame: 'deep' } },
    { p: 'door', at: [0, 0.05, -9.5], o: { w: 3, h: 3.25, leaves: 2, glass: 'full' } },
    { p: 'window', at: [10, 1.25, -1.75], turn: 6, o: { w: 2.5, h: 2, frame: 'deep' }, row: [4, 3] },
    { p: 'window', at: [-10, 1.25, -1.75], turn: 2, o: { w: 2.5, h: 2, frame: 'deep' }, row: [4, 3] },

    // The screen, and what stands behind it.
    { p: 'block', at: [0, 0, 5.9], o: { w: 21, d: 2.25, h: 5 } },
    { p: 'tech_laptop_lid', at: [0, 5, 5], o: { w: 21, h: 11, lean: 1.75, thick: 0.9 } },
    { p: 'roll_door', at: [5, 0.05, 7.05], turn: 4, o: { w: 4, h: 3.75, ribs: 5 } },
    { p: 'window', at: [-3.5, 1.5, 7.05], turn: 4, o: { w: 2.5, h: 2, frame: 'deep' }, row: [3, 3.5] },
    { p: 'crates', at: [-9.5, 0, 9.5], o: { n: 3, size: 1.1, skin: 'metal' } },
  ],
};
export default recipe;
