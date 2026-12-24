import type { Recipe } from '../kit/recipe';

/** The village in a flower pot: three small houses, their washing and a tree, growing out of a pot of flats. */
const recipe: Recipe = {
  v: 1,
  id: 'R102-3',
  name: 'Village in a flower pot',
  w: 16,
  d: 16,
  paint: {
    wall: 'apricot',
    wall_alt: 'cream',
    roof: 'terracotta',
    accent: 'tomato',
    door: 'teal',
    awning: 'red',
    sign: 'yellow',
    wood: 'larch',
    trim: 'snow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16 } },
    { p: 'ground', at: [0, 0, -6.75], o: { w: 2.5, d: 2.5, of: 'paving', layer: 1 } },
    { p: 'hedge', at: [0, 0, -7.25], o: { w: 5.5, d: 0.75, h: 0.75 }, row: [2, 9.25] },
    { p: 'again_pot', at: [0, 0, 0.25], o: { r: 7.25, h: 10.5, taper: 0.8, brim: 2.25, rows: 3 } },
    { p: 'door', at: [0, 0.05, -5.35], o: { w: 2, h: 2.5, glass: 'light', leaves: 2, top: 'arch' } },
    { p: 'canopy', at: [0, 2.8, -5.3], o: { w: 3, out: 1.25, h: 0.25, skin: 'accent' } },

    // The village.
    { p: 'block', at: [-3.4, 10.5, -0.5], o: { w: 3.25, d: 4, h: 2.25, skin: 'wall_alt' } },
    {
      p: 'house_roof',
      at: [-3.4, 12.75, -0.5],
      o: { w: 3.25, d: 4, rise: 2.25, eave: 0.25, courses: 2, ends: 'wall_alt' },
    },
    { p: 'door', at: [-3.4, 10.6, -2.5], o: { w: 1.25, h: 2, glass: 'light' } },
    { p: 'block', at: [0.4, 10.5, 3], o: { w: 3.5, d: 3.5, h: 3.5, skin: 'accent' } },
    {
      p: 'house_roof',
      at: [0.4, 14, 3],
      o: { w: 3.5, d: 3.5, rise: 2.25, eave: 0.25, courses: 2, ends: 'accent' },
    },
    { p: 'window', at: [0.4, 12.2, 1.25], o: { w: 1.25, h: 1.25 } },
    { p: 'window', at: [0.4, 11.4, 4.75], turn: 4, o: { w: 1.25, h: 1.25 } },
    { p: 'block', at: [3.7, 10.5, -1], o: { w: 3.25, d: 3.5, h: 2.5, skin: 'wall_alt' } },
    {
      p: 'house_roof',
      at: [3.7, 13, -1],
      turn: 2,
      o: { w: 3.5, d: 3.25, rise: 2, eave: 0.25, courses: 2, ends: 'wall_alt' },
    },
    { p: 'door', at: [3.7, 10.6, -2.75], o: { w: 1.25, h: 2, glass: 'light' } },
    { p: 'chimney', at: [4.4, 13.75, -0.25], o: { w: 0.75, d: 0.75, h: 1.75, skin: 'accent' } },
    { p: 'washing', at: [0.1, 10.5, -4.2], o: { w: 4.25, n: 5 } },
    { p: 'door', at: [0, 0.05, 5.85], turn: 4, o: { w: 1.5, h: 2.5 } },
    { p: 'tree_spot', at: [6, 0, 6.75] },
    { p: 'tree_spot', at: [-6, 0, 6.75] },
  ],
};
export default recipe;
