import type { Recipe } from '../kit/recipe';

/**
 * The stove maker: the works is a pot-bellied stove, its fire glowing behind bars, its pipe the chimney.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I002-2',
  name: 'Stove maker',
  w: 16,
  d: 16,
  paint: {
    wall: 'rose',
    wall_alt: 'white',
    roof: 'slate',
    accent: 'marigold',
    awning: 'red',
    door: 'navy',
    metal: 'coal',
    wood: 'walnut',
    shop_glass: 'marigold',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'paving' } },
    { p: 'work_giant_stove', at: [-2.75, 0, -1.25], o: { r: 4.5, h: 8, pipe: 5 } },
    // The way in, at its side.
    { p: 'block', at: [4.75, 0, 0.75], o: { w: 5.5, d: 10.5, h: 3.75, skin: 'wall_alt' } },
    {
      p: 'fac_shed_roof',
      at: [4.75, 3.75, 0.75],
      o: { w: 5.5, d: 10.5, rise: 2.25, seams: 3, ends: 'wall_alt' },
    },
    { p: 'door', at: [3.6, 0.05, -4.5], o: { w: 1.5, h: 2.5 } },
    { p: 'window', at: [6, 1, -4.5], o: { w: 1.5, h: 1.5, bars: 'cross' } },
    { p: 'window', at: [7.5, 1, 0.75], turn: 6, o: { w: 1.75, h: 1.5, bars: 'cross' }, row: [3, 3] },
    { p: 'roll_door', at: [4.75, 0.05, 6], turn: 4, o: { w: 3.25, h: 2.75, ribs: 4 } },
    { p: 'fac_log_pile', at: [-4.5, 0, -6.75], o: { n: 5, tiers: 2, r: 0.5, l: 1.75, ends: 'trim' } },
    { p: 'heap', at: [-4, 0, 6], o: { w: 5, d: 2.5, h: 1.5, skin: 'metal' } },
  ],
};
export default recipe;
