import type { Recipe } from '../kit/recipe';

/**
 * The hop farm: two round kilns with tall tiled hats and white cowls, which let the steam out, beside the barn, and
 * hops climbing their poles behind.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I001-3',
  name: 'Hop farm',
  w: 16,
  d: 16,
  paint: {
    wall: 'pistachio',
    wall_alt: 'redbrick',
    roof: 'terracotta',
    accent: 'brick',
    door: 'navy',
    metal: 'coal',
    wood: 'walnut',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16 } },
    { p: 'ground', at: [3, 0, -6.4], o: { w: 3.5, d: 3, of: 'paving', layer: 1 } },
    // The barn.
    { p: 'block', at: [3, 0, -0.25], o: { w: 8.5, d: 9.5, h: 4 } },
    { p: 'house_roof', at: [3, 4, -0.25], o: { w: 8.5, d: 9.5, rise: 3, eave: 0.4, verge: 0.4, courses: 2 } },
    { p: 'barn_door', at: [3, 0.05, -5], o: { w: 3, h: 3 } },
    { p: 'window', at: [3, 4.6, -5], o: { w: 1.25, h: 1.25 } },
    { p: 'window', at: [6, 1.25, -5], o: { w: 1.25, h: 1.5, bars: 'cross' } },
    { p: 'window', at: [7.25, 1.25, -0.25], turn: 6, o: { w: 1.25, h: 1.5 }, row: [2, 4] },
    { p: 'door', at: [3, 0.05, 4.5], turn: 4, o: { w: 1.75, h: 2.5, glass: 'none' } },
    // The kilns.
    { p: 'work_oast', at: [-4.1, 0, -3.5], o: { r: 2.75, h: 4.5, rise: 5.25 } },
    { p: 'work_oast', at: [-4.1, 0, 2.25], o: { r: 2.75, h: 4.5, rise: 5.25 } },
    { p: 'door', at: [-4.1, 0.05, -6.35], o: { w: 1.25, h: 2.25, glass: 'none' } },
    { p: 'window', at: [-6.85, 1.75, -3.5], turn: 2, o: { w: 1.25, h: 1.5 } },
    { p: 'window', at: [-6.85, 1.75, 2.25], turn: 2, o: { w: 1.25, h: 1.5 } },
    // The hops.
    { p: 'work_crops', at: [0, 0, 6.5], o: { of: 'hops', n: 6, l: 2, apart: 2.5, h: 3.25 } },
  ],
};
export default recipe;
