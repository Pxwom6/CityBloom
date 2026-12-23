import type { Recipe } from '../kit/recipe';

/** The telescope house: three houses in a row, each small enough to slide into the one in front. */
const recipe: Recipe = {
  v: 1,
  id: 'R003-4',
  name: 'Telescope house',
  w: 8,
  d: 24,
  paint: {
    wall: 'lagoon',
    wall_alt: 'cream',
    roof: 'terracotta',
    accent: 'brick',
    door: 'tomato',
    wood: 'oak',
    awning: 'red',
    sign: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 24 } },
    { p: 'ground', at: [0, 0, -9.9], o: { w: 1.25, d: 4.25, of: 'paving', layer: 1 } },
    { p: 'hedge', at: [2.5, 0, -11.55], o: { w: 2.75, d: 0.75, h: 0.75 } },
    { p: 'hedge', at: [-2.5, 0, -11.55], o: { w: 2.75, d: 0.75, h: 0.75 } },

    // The big one.
    { p: 'block', at: [0, 0, -4.5], o: { w: 6, d: 6.5, h: 5.75 } },
    { p: 'house_roof', at: [0, 5.75, -4.5], o: { w: 6, d: 6.5, rise: 3, eave: 0.3, courses: 3 } },
    { p: 'porch', at: [0, 0, -7.75], o: { w: 2.25, out: 1.25, h: 2.5 } },
    { p: 'door', at: [0, 0.25, -7.75], o: { w: 1.25, h: 2.25 } },
    { p: 'window', at: [2, 0.8, -7.75], o: { w: 1.25, h: 1.5, bars: 'cross' } },
    { p: 'window', at: [-2, 0.8, -7.75], o: { w: 1.25, h: 1.5, bars: 'cross' } },
    { p: 'window', at: [0, 3.75, -7.75], o: { w: 1.25, h: 1.5, bars: 'cross' }, row: [3, 2] },
    { p: 'round_window', at: [0, 6.9, -7.75], o: { r: 0.6 } },
    { p: 'window', at: [3, 0.8, -4.5], turn: 6, o: { w: 1.25, h: 1.5 }, row: [2, 2.75], up: [2, 2.95] },
    { p: 'window', at: [-3, 0.8, -4.5], turn: 2, o: { w: 1.25, h: 1.5 }, row: [2, 2.75], up: [2, 2.95] },
    { p: 'chimney', at: [1.25, 7, -2.25], o: { w: 0.75, d: 0.75, h: 3 } },

    // The middle one.
    { p: 'block', at: [0, 0, 1], o: { w: 4.75, d: 4.5, h: 4, skin: 'wall_alt' } },
    {
      p: 'house_roof',
      at: [0, 4, 1],
      o: { w: 4.75, d: 4.5, rise: 2.5, eave: 0.3, courses: 2, ends: 'wall_alt' },
    },
    { p: 'window', at: [2.375, 1.4, 1], turn: 6, o: { w: 1.25, h: 1.75 }, row: [2, 2] },
    { p: 'window', at: [-2.375, 1.4, 1], turn: 2, o: { w: 1.25, h: 1.75 }, row: [2, 2] },

    // The little one, with the back door.
    { p: 'block', at: [0, 0, 5], o: { w: 3.5, d: 3.5, h: 2.5 } },
    { p: 'house_roof', at: [0, 2.5, 5], o: { w: 3.5, d: 3.5, rise: 2, eave: 0.3, courses: 2 } },
    { p: 'window', at: [1.75, 0.9, 5], turn: 6, o: { w: 1.25, h: 1.25 } },
    { p: 'window', at: [-1.75, 0.9, 5], turn: 2, o: { w: 1.25, h: 1.25 } },
    { p: 'door', at: [0, 0.1, 6.75], turn: 4, o: { w: 1.25, h: 2.25, glass: 'full' } },
    { p: 'awning', at: [0, 2.55, 6.75], turn: 4, o: { w: 2.5, out: 1, drop: 0.35, stripes: 3, edge: 0.2 } },
    { p: 'round_window', at: [0, 5, 3.25], turn: 4, o: { r: 0.5, bars: 'none' } },
    { p: 'round_window', at: [0, 7, -1.25], turn: 4, o: { r: 0.6, bars: 'none' } },
    { p: 'flower_bed', at: [2.2, 0, 5], turn: 2, o: { w: 3, d: 0.75 } },
    { p: 'flower_bed', at: [-2.2, 0, 5], turn: 2, o: { w: 3, d: 0.75 } },

    { p: 'washing', at: [0.5, 0, 9], o: { w: 5, n: 5 } },
    { p: 'planter', at: [2.75, 0, 11], o: { w: 2, d: 0.75, h: 0.25, tall: 0.25 } },
    { p: 'tree_spot', at: [-2.5, 0, 10.75] },
  ],
};
export default recipe;
