import type { Recipe } from '../kit/recipe';

/** The timbered house: dark beams on white, its upper floor leaning out over the lower as if to see who is at the door. */
const recipe: Recipe = {
  v: 1,
  id: 'R012-3',
  name: 'Timbered house',
  w: 8,
  d: 16,
  paint: {
    wall: 'ivory',
    wall_alt: 'cream',
    roof: 'terracotta',
    accent: 'brick',
    door: 'sunflower',
    wood: 'walnut',
    awning: 'red',
    sign: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 16 } },
    { p: 'ground', at: [-1.25, 0, -5.4], o: { w: 1.25, d: 5.25, of: 'paving', layer: 1 } },
    { p: 'hedge', at: [1.65, 0, -7.55], o: { w: 4, d: 0.75, h: 0.75 } },

    // Brick below, beams above, a steep roof over all.
    { p: 'block', at: [0, 0, 0.5], o: { w: 5.25, d: 6.75, h: 2.75, skin: 'accent' } },
    { p: 'block', at: [0, 2.75, 0.25], o: { w: 6, d: 7.75, h: 2.5 } },
    {
      p: 'house_roof',
      at: [0, 5.25, 0.25],
      o: { w: 6, d: 7.75, rise: 3.75, eave: 0.3, verge: 0.35, courses: 4, edge: 'wood' },
    },
    { p: 'timbers', at: [0, 2.75, -3.625], o: { w: 6, h: 2.5, bays: 4, braces: 'ends', peak: 3.75 } },
    { p: 'timbers', at: [3, 2.75, 0.25], turn: 6, o: { w: 7.75, h: 2.5, bays: 5, braces: 'ends' } },
    { p: 'timbers', at: [-3, 2.75, 0.25], turn: 2, o: { w: 7.75, h: 2.5, bays: 5, braces: 'ends' } },
    { p: 'timbers', at: [0, 2.75, 4.125], turn: 4, o: { w: 6, h: 2.5, bays: 4, braces: 'ends', peak: 3.75 } },

    // The front.
    { p: 'door', at: [-1.25, 0.1, -2.875], o: { w: 1.25, h: 2.25 } },
    { p: 'window', at: [1, 0.8, -2.875], o: { w: 2, h: 1.5, bars: 'grid' } },
    { p: 'window', at: [0, 3.35, -3.625], o: { w: 1.25, h: 1.5, bars: 'cross' }, row: [2, 1.45] },
    { p: 'window', at: [0, 5.6, -3.625], o: { w: 1.25, h: 1.25, bars: 'cross' } },
    { p: 'flower_box', at: [1, 0.45, -2.875], o: { w: 2.25, flowers: 'awning' } },

    // A great brick chimney up one side.
    { p: 'block', at: [2.95, 0, 1.5], o: { w: 1.5, d: 1.5, h: 5, skin: 'accent' } },
    { p: 'chimney', at: [3, 5, 1.5], o: { w: 1, d: 1.25, h: 5, pots: 2 } },

    { p: 'window', at: [2.625, 0.8, -1.25], turn: 6, o: { w: 1.25, h: 1.5 } },
    { p: 'window', at: [3, 3.35, -1.3], turn: 6, o: { w: 1.25, h: 1.5 } },
    { p: 'window', at: [-2.625, 0.8, 0.5], turn: 2, o: { w: 1.25, h: 1.5 }, row: [2, 3] },
    { p: 'window', at: [-3, 3.35, 0.25], turn: 2, o: { w: 1.25, h: 1.5 }, row: [2, 3] },
    { p: 'door', at: [1.25, 0.1, 3.875], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'window', at: [0, 3.35, 4.125], turn: 4, o: { w: 1.25, h: 1.5 }, row: [2, 1.45] },
    { p: 'tree_spot', at: [-2.25, 0, 6.6] },
  ],
};
export default recipe;
