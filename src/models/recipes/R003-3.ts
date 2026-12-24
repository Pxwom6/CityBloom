import type { Recipe } from '../kit/recipe';

/** The double-decker porch: a porch upstairs and a porch downstairs, and one big roof over both. */
const recipe: Recipe = {
  v: 1,
  id: 'R003-3',
  name: 'Double-decker porch',
  w: 8,
  d: 16,
  paint: {
    wall: 'periwinkle',
    wall_alt: 'cream',
    roof: 'terracotta',
    accent: 'brick',
    door: 'tomato',
    wood: 'oak',
    awning: 'red',
    sign: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 16 } },
    { p: 'ground', at: [0, 0, -6.6], o: { w: 1.5, d: 2.75, of: 'paving', layer: 1 } },
    { p: 'flower_bed', at: [2.4, 0, -5.35], o: { w: 2, d: 0.75 } },
    { p: 'flower_bed', at: [-2.4, 0, -5.35], o: { w: 2, d: 0.75 } },

    { p: 'block', at: [0, 0, 0.75], o: { w: 6, d: 7.25, h: 5.75 } },
    {
      p: 'house_roof',
      at: [0, 5.75, 0],
      o: { w: 6, d: 8.75, rise: 2.75, eave: 0.35, verge: 0.25, courses: 3 },
    },
    { p: 'chimney', at: [1.5, 6.5, 2.5], o: { w: 0.75, d: 0.75, h: 3 } },

    // The porches, one on the other, under the gable.
    {
      p: 'veranda',
      at: [0, 0, -2.875],
      o: { w: 6, out: 1.5, h: 2.75, storeys: 2, floor: 0.2, posts: 4, roof: 'none' },
    },
    { p: 'stairs', at: [0, 0, -4.375], o: { w: 1.75, n: 1, rise: 0.25, skin: 'wood' } },
    { p: 'round_window', at: [0, 6.85, -4.375], o: { r: 0.6 } },
    { p: 'door', at: [0, 0.25, -2.875], o: { w: 1.25, h: 2.25 } },
    { p: 'window', at: [1.95, 0.8, -2.875], o: { w: 1.25, h: 1.5 } },
    { p: 'window', at: [-1.95, 0.8, -2.875], o: { w: 1.25, h: 1.5 } },
    { p: 'door', at: [0, 3.1, -2.875], o: { w: 1.25, h: 2.25, glass: 'full' } },
    { p: 'window', at: [1.95, 3.6, -2.875], o: { w: 1.25, h: 1.5 } },
    { p: 'window', at: [-1.95, 3.6, -2.875], o: { w: 1.25, h: 1.5 } },

    { p: 'window', at: [3, 0.8, 0.75], turn: 6, o: { w: 1.25, h: 1.5 }, row: [2, 3], up: [2, 2.85] },
    { p: 'window', at: [-3, 0.8, 0.75], turn: 2, o: { w: 1.25, h: 1.5 }, row: [2, 3], up: [2, 2.85] },
    { p: 'porch', at: [1.25, 0, 4.375], turn: 4, o: { w: 2.25, out: 1.25, h: 2.5 } },
    { p: 'door', at: [1.25, 0.25, 4.375], turn: 4, o: { w: 1.25, h: 2.25, glass: 'full' } },
    { p: 'round_window', at: [0, 6.85, 4.375], turn: 4, o: { r: 0.6 } },
    { p: 'flower_box', at: [0, 3.3, 4.375], turn: 4, o: { w: 1.5, flowers: 'awning' }, row: [2, 2.5] },
    { p: 'window', at: [-1.25, 0.8, 4.375], turn: 4, o: { w: 1.25, h: 1.5 } },
    { p: 'window', at: [0, 3.65, 4.375], turn: 4, o: { w: 1.25, h: 1.5 }, row: [2, 2.5] },
    { p: 'tree_spot', at: [2, 0, 6.75] },
  ],
};
export default recipe;
