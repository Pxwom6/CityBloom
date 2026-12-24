import type { Recipe } from '../kit/recipe';

/** The swept-roof tea house: two roofs, one above the other, their corners turned up, over a deck beside a pond. */
const recipe: Recipe = {
  v: 1,
  id: 'R023-3',
  name: 'Swept-roof tea house',
  w: 8,
  d: 16,
  paint: {
    wall: 'white',
    wall_alt: 'white',
    roof: 'pine',
    accent: 'tomato',
    door: 'tomato',
    wood: 'walnut',
    metal: 'gunmetal',
    awning: 'red',
    sign: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 16 } },
    { p: 'ground', at: [1.75, 0, -5.9], o: { w: 4, d: 3.25, of: 'water', layer: 1 } },
    { p: 'ground', at: [-1.75, 0, -6.1], o: { w: 1.5, d: 3.75, of: 'paving', layer: 1 } },
    { p: 'heap', at: [3.4, 0, -4.3], o: { w: 1.25, d: 1, h: 0.75, skin: 'metal' } },
    { p: 'topiary', at: [-3.25, 0, -6.75], o: { shape: 'ball', r: 0.6, h: 1.25, box: false } },

    // The deck, the lower house and its roof.
    { p: 'block', at: [0, 0, 0.5], o: { w: 7, d: 8.5, h: 0.4, skin: 'wood' } },
    { p: 'stairs', at: [-1.75, 0, -3.75], o: { w: 1.5, n: 1, rise: 0.25, skin: 'wood' } },
    { p: 'block', at: [0, 0.4, 0.75], o: { w: 5, d: 6.5, h: 2.6 } },
    {
      p: 'timbers',
      at: [0, 0.4, -2.5],
      o: { w: 5, h: 2.6, bays: 4, braces: 'none', beam: 0.2, skin: 'accent' },
    },
    { p: 'pillars', at: [0, 0.4, -3.4], o: { w: 6.5, n: 4, h: 2.6, style: 'post', r: 0.3, skin: 'accent' } },
    {
      p: 'hat_roof',
      at: [0, 3, 0.4],
      o: { style: 'bell', w: 5, d: 7, rise: 2, eave: 1.05, thick: 0.2, courses: 3, tips: true },
    },

    // The upper one.
    { p: 'block', at: [0, 3.6, 0.6], o: { w: 3.25, d: 4.25, h: 2.4 } },
    {
      p: 'timbers',
      at: [0, 4.25, -1.525],
      o: { w: 3.25, h: 1.75, bays: 3, braces: 'none', beam: 0.2, skin: 'accent' },
    },
    {
      p: 'hat_roof',
      at: [0, 6, 0.6],
      o: { style: 'bell', w: 3.25, d: 4.25, rise: 2.25, eave: 0.9, thick: 0.2, courses: 3, tips: true },
    },

    { p: 'door', at: [-1.75, 0.4, -2.5], o: { w: 1.25, h: 2.25, glass: 'full' } },
    { p: 'window', at: [0.95, 0.95, -2.5], o: { w: 2.5, h: 1.75, bars: 'grid' } },
    { p: 'window', at: [0, 4.5, -1.525], o: { w: 1.25, h: 1.25, bars: 'grid' }, row: [2, 1.5] },
    { p: 'window', at: [1.625, 4.5, 0.6], turn: 6, o: { w: 1.25, h: 1.25 }, row: [2, 1.75] },
    { p: 'window', at: [-1.625, 4.5, 0.6], turn: 2, o: { w: 1.25, h: 1.25 }, row: [2, 1.75] },
    { p: 'window', at: [2.5, 0.95, 0.75], turn: 6, o: { w: 1.25, h: 1.75 }, row: [3, 2] },
    { p: 'window', at: [-2.5, 0.95, 0.75], turn: 2, o: { w: 1.25, h: 1.75 }, row: [3, 2] },
    { p: 'door', at: [0, 0.4, 4], turn: 4, o: { w: 1.25, h: 2.25, glass: 'full' } },
    { p: 'tree_spot', at: [2, 0, 6.75] },
  ],
};
export default recipe;
