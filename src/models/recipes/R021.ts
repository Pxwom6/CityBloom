import type { Recipe } from '../kit/recipe';

/** The garden temple: a white cottage with the front of a temple, four pillars and a pediment, between clipped bushes. */
const recipe: Recipe = {
  v: 1,
  id: 'R021',
  name: 'Garden temple',
  w: 8,
  d: 16,
  paint: {
    wall: 'white',
    wall_alt: 'white',
    roof: 'verdigris',
    accent: 'concrete',
    door: 'navy',
    wood: 'walnut',
    awning: 'blue',
    sign: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 16 } },
    { p: 'ground', at: [0, 0, -6.2], o: { w: 2, d: 3.5, of: 'paving', layer: 1 } },
    { p: 'topiary', at: [2.4, 0, -6.4], o: { r: 0.6, h: 2.25 } },
    { p: 'topiary', at: [-2.4, 0, -6.4], o: { r: 0.6, h: 2.25 } },

    // The floor, the rooms, the pillars, and one roof over all of them.
    { p: 'block', at: [0, 0, 0], o: { w: 6, d: 8, h: 0.35, skin: 'paving' } },
    { p: 'stairs', at: [0, 0, -4], o: { w: 3, n: 2, rise: 0.35, tread: 0.3 } },
    { p: 'block', at: [0, 0.35, 1], o: { w: 5.25, d: 5.5, h: 3 } },
    { p: 'pillars', at: [0, 0.35, -3.4], o: { w: 5.5, n: 4, r: 0.25, h: 3 } },
    { p: 'block', at: [0, 3.35, 0], o: { w: 5.75, d: 7.75, h: 0.5, skin: 'trim' } },
    {
      p: 'house_roof',
      at: [0, 3.85, 0],
      o: { w: 5.75, d: 7.75, rise: 1.75, eave: 0.2, verge: 0.1, courses: 3, ends: 'trim' },
    },
    { p: 'round_window', at: [0, 4.5, -3.875], o: { r: 0.5, bars: 'none' } },

    { p: 'door', at: [0, 0.35, -1.75], o: { w: 1.5, h: 2.6, leaves: 2, glass: 'full' } },
    { p: 'window', at: [1.75, 0.75, -1.75], o: { w: 1.25, h: 2, bars: 'grid' } },
    { p: 'window', at: [-1.75, 0.75, -1.75], o: { w: 1.25, h: 2, bars: 'grid' } },
    { p: 'window', at: [2.625, 0.75, 1], turn: 6, o: { w: 1.25, h: 2 }, row: [2, 2.5] },
    { p: 'window', at: [-2.625, 0.75, 1], turn: 2, o: { w: 1.25, h: 2 }, row: [2, 2.5] },
    { p: 'door', at: [0, 0.35, 3.75], turn: 4, o: { w: 2, h: 2.5, leaves: 2, glass: 'full' } },

    // The pool.
    { p: 'ground', at: [0, 0, 6], o: { w: 5.5, d: 3, of: 'paving', layer: 1 } },
    { p: 'ground', at: [0, 0, 6], o: { w: 4.5, d: 2, of: 'water', layer: 2 } },
    { p: 'tree_spot', at: [-3.2, 0, 7.2] },
  ],
};
export default recipe;
