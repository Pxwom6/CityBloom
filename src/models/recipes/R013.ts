import type { Recipe } from '../kit/recipe';

/** The lighthouse keeper’s house: a white cottage beside a striped lighthouse, its lamp lit every night. */
const recipe: Recipe = {
  v: 1,
  id: 'R013',
  name: 'Lighthouse keeper’s house',
  w: 16,
  d: 24,
  paint: {
    wall: 'white',
    wall_alt: 'lagoon',
    roof: 'slate',
    accent: 'tomato',
    door: 'navy',
    wood: 'oak',
    awning: 'blue',
    sign: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24 } },
    { p: 'ground', at: [3, 0, -8.6], o: { w: 1.5, d: 6.75, of: 'paving', layer: 1 } },
    { p: 'ground', at: [-3.75, 0, -8.6], o: { w: 1.5, d: 6.75, of: 'paving', layer: 1 } },
    { p: 'hedge', at: [5.9, 0, -11.55], o: { w: 4, d: 0.75, h: 0.75 } },
    { p: 'hedge', at: [-0.4, 0, -11.55], o: { w: 5, d: 0.75, h: 0.75 } },

    // The lighthouse.
    {
      p: 'taper_tower',
      at: [-3.75, 0, -3],
      o: { r: 2.25, h: 11.25, lean: 0.05, stripes: 5, skin: 'trim', second: 'accent' },
    },
    { p: 'lantern', at: [-3.75, 11.25, -3], o: { r: 1.5, h: 1.5, out: 0.65, rise: 1.5 } },
    { p: 'door', at: [-3.75, 0.1, -5.25], o: { w: 1.5, h: 2.5, top: 'round' } },
    { p: 'taper_window', at: [-3.75, 5, -5], o: { w: 1, h: 1.25, lean: 0.05 }, up: [1, 0] },
    { p: 'taper_window', at: [-3.75, 9.3, -4.8], o: { w: 1, h: 1.25, lean: 0.05 } },
    { p: 'taper_window', at: [-5.9, 2.8, -3], turn: 2, o: { w: 1, h: 1.25, lean: 0.05 } },
    { p: 'taper_window', at: [-5.7, 7.2, -3], turn: 2, o: { w: 1, h: 1.25, lean: 0.05 } },

    // The keeper’s house.
    { p: 'block', at: [2.5, 0, -1.5], o: { w: 8.5, d: 6.5, h: 3, skin: 'wall_alt' } },
    {
      p: 'house_roof',
      at: [2.5, 3, -1.5],
      turn: 2,
      o: { w: 6.5, d: 8.5, rise: 3, eave: 0.4, courses: 3, ends: 'wall_alt' },
    },
    { p: 'porch', at: [3, 0, -4.75], o: { w: 2.25, out: 1.25, h: 2.5 } },
    { p: 'door', at: [3, 0.25, -4.75], o: { w: 1.25, h: 2.25 } },
    { p: 'window', at: [5.4, 0.9, -4.75], o: { w: 1.25, h: 1.5, bars: 'cross' } },
    { p: 'window', at: [0.5, 0.9, -4.75], o: { w: 1.25, h: 1.5, bars: 'cross' } },
    { p: 'dormer', at: [5, 3.85, -4.1], o: { w: 1.75, h: 1.25, d: 2, skin: 'wall_alt' } },
    { p: 'dormer', at: [1, 3.85, -4.1], o: { w: 1.75, h: 1.25, d: 2, skin: 'wall_alt' } },
    { p: 'window', at: [6.75, 0.9, -1.5], turn: 6, o: { w: 1.25, h: 1.5 }, row: [2, 2.75] },
    { p: 'round_window', at: [6.75, 4.25, -1.5], turn: 6, o: { r: 0.6 } },
    { p: 'window', at: [2.5, 0.9, 1.75], turn: 4, o: { w: 1.25, h: 1.5 }, row: [3, 2.5] },
    { p: 'chimney', at: [5.5, 4.25, 0], o: { w: 0.75, d: 1, h: 3.25 } },

    // Rocks, and a pond to keep watch over.
    { p: 'heap', at: [-6.6, 0, -5.4], o: { w: 2, d: 1.75, h: 1, skin: 'metal' } },
    { p: 'heap', at: [-1.2, 0, 3.6], o: { w: 2.25, d: 1.75, h: 1, skin: 'metal' } },
    { p: 'ground', at: [-3.5, 0, 6.5], o: { w: 7, d: 4.5, of: 'water', layer: 1 } },
    { p: 'tree_spot', at: [5.5, 0, 9] },
    { p: 'tree_spot', at: [2.5, 0, 6] },
  ],
};
export default recipe;
