import type { Recipe } from '../kit/recipe';

/** The long-backed house: two storeys at the front, one at the back, and a roof that runs all the way down between. */
const recipe: Recipe = {
  v: 1,
  id: 'R002-2',
  name: 'Long-backed house',
  w: 8,
  d: 16,
  paint: {
    wall: 'pistachio',
    wall_alt: 'cream',
    roof: 'terracotta',
    accent: 'brick',
    door: 'tomato',
    wood: 'oak',
    sign: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 16 } },
    { p: 'ground', at: [0, 0, -6.1], o: { w: 1.25, d: 3.75, of: 'paving', layer: 1 } },
    { p: 'hedge', at: [2.5, 0, -7.55], o: { w: 2.75, d: 0.75, h: 0.75 } },
    { p: 'hedge', at: [-2.5, 0, -7.55], o: { w: 2.75, d: 0.75, h: 0.75 } },

    { p: 'block', at: [0, 0, -0.25], o: { w: 5.75, d: 8, h: 2.75 } },
    {
      p: 'house_roof',
      at: [0, 2.75, -0.25],
      turn: 2,
      o: { shape: 'long', w: 8, d: 5.75, rise: 4.25, front: 2.75, eave: 0.35, verge: 0.35, courses: 4 },
    },
    { p: 'chimney', at: [0, 5.5, -1.9], o: { w: 1.25, d: 0.75, h: 3, pots: 2 } },

    // A plain, neat front.
    { p: 'door', at: [0, 0.25, -4.25], o: { w: 1.25, h: 2.25, glass: 'over' } },
    { p: 'stairs', at: [0, 0, -4.25], o: { w: 1.75, n: 1, rise: 0.25, tread: 0.75 } },
    { p: 'canopy', at: [0, 2.6, -4.25], o: { w: 2, out: 0.75, h: 0.2, skin: 'trim' } },
    { p: 'window', at: [1.85, 0.55, -4.25], o: { w: 1.25, h: 1.5, bars: 'cross', shutters: true } },
    { p: 'window', at: [-1.85, 0.55, -4.25], o: { w: 1.25, h: 1.5, bars: 'cross', shutters: true } },
    { p: 'window', at: [0, 3.55, -4.25], o: { w: 1.25, h: 1.5, bars: 'cross' }, row: [3, 1.85] },

    // Its sides show how it grew.
    { p: 'window', at: [2.875, 0.8, -0.25], turn: 6, o: { w: 1.25, h: 1.5 }, row: [3, 2.5] },
    { p: 'window', at: [2.875, 3.5, -2], turn: 6, o: { w: 1.25, h: 1.5 }, row: [2, 2.25] },
    { p: 'window', at: [-2.875, 0.8, -0.25], turn: 2, o: { w: 1.25, h: 1.5 }, row: [3, 2.5] },
    { p: 'window', at: [-2.875, 3.5, -2], turn: 2, o: { w: 1.25, h: 1.5 }, row: [2, 2.25] },
    { p: 'door', at: [1.25, 0.1, 3.75], turn: 4, o: { w: 1.25, h: 2.25, glass: 'none' } },
    { p: 'window', at: [-1.25, 0.8, 3.75], turn: 4, o: { w: 1.25, h: 1.5 } },
    { p: 'planter', at: [2, 0, 6.5], o: { w: 2.5, d: 0.75, h: 0.25, tall: 0.25 } },
    { p: 'tree_spot', at: [-2.4, 0, 6.5] },
  ],
};
export default recipe;
