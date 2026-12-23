import type { Recipe } from '../kit/recipe';

/**
 * The joiner's: a long shop with its big doors open to the yard, a lean-to of planks at its side, and a flag on the
 * ridge that shows the wind. Any village has one; its walls and roof take the game's colours.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I011-4',
  name: 'Joiner’s shop',
  w: 16,
  d: 16,
  paint: {
    wall: 'pistachio',
    wall_alt: 'oat',
    roof: 'terracotta',
    accent: 'marigold',
    awning: 'blue',
    sign: 'yellow',
    door: 'oak',
    metal: 'steel',
    wood: 'larch',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'grass' } },
    { p: 'ground', at: [1.5, 0, -5.5], o: { w: 9, d: 5, of: 'paving', layer: 1 } },

    { p: 'block', at: [1.75, 0, 1.75], o: { w: 9, d: 10.5, h: 4.25 } },
    {
      p: 'band',
      at: [1.75, 0, 1.75],
      o: { w: 9, d: 10.5, style: 'plinth', h: 0.6, out: 0.12, skin: 'wall_alt' },
    },
    {
      p: 'house_roof',
      at: [1.75, 4.25, 1.75],
      o: { w: 9, d: 10.5, rise: 3.75, eave: 0.5, verge: 0.6, courses: 3 },
    },
    { p: 'barn_door', at: [1.75, 0.05, -3.5], o: { w: 4, h: 3.5 } },
    { p: 'window', at: [1.75, 5, -3.5], o: { w: 1.5, h: 1.5, bars: 'cross' } },
    { p: 'window', at: [5, 1.25, -3.5], o: { w: 1.25, h: 1.75, bars: 'middle' } },
    { p: 'window', at: [-1.5, 1.25, -3.5], o: { w: 1.25, h: 1.75, bars: 'middle' } },
    { p: 'window', at: [6.25, 1.25, 1.75], turn: 6, o: { w: 1.75, h: 1.75, bars: 'cross' }, row: [3, 3.1] },
    { p: 'window', at: [1.75, 1.25, 7], turn: 4, o: { w: 1.75, h: 1.75, bars: 'cross' }, row: [2, 5.5] },
    { p: 'door', at: [1.75, 0.05, 7], turn: 4, o: { w: 1.5, h: 2.5 } },
    { p: 'pennant', at: [1.75, 7.9, 6], o: { h: 1.75, w: 1.25, skin: 'accent' } },

    // Planks under the lean-to, and more in the yard.
    { p: 'lean_roof', at: [-4.5, 2.5, 2.5], turn: 2, o: { w: 8, d: 3.25, rise: 1.25 } },
    { p: 'block', at: [-5.8, 0, -1.2], o: { w: 0.35, d: 0.35, h: 2.6, skin: 'trim' } },
    { p: 'block', at: [-5.8, 0, 6.2], o: { w: 0.35, d: 0.35, h: 2.6, skin: 'trim' } },
    { p: 'fac_plank_stack', at: [-4.6, 0, 1], turn: 2, o: { w: 4, d: 1.75, n: 5 } },
    { p: 'fac_plank_stack', at: [-4.6, 0, 5], turn: 2, o: { w: 2.5, d: 1.75, n: 4, skin: 'sign' } },
    { p: 'fac_log_pile', at: [-5, 0, -4.5], o: { n: 3, tiers: 3, r: 0.5, l: 3.5 } },
    { p: 'work_rail_fence', at: [-4.75, 0, -7.4], o: { w: 5.5, n: 3 } },
    { p: 'hedge', at: [6.6, 0, -6.9], o: { w: 2, d: 1, h: 0.8 } },
    { p: 'tree_spot', at: [6.75, 0, -5] },
  ],
};
export default recipe;
