import type { Recipe } from '../kit/recipe';

/** The broad-brimmed cottage: a square little house under a roof like a sun hat, whose brim shades a veranda. */
const recipe: Recipe = {
  v: 1,
  id: 'R001-2',
  name: 'Sun-hat cottage',
  w: 8,
  d: 16,
  paint: {
    wall: 'lagoon',
    wall_alt: 'cream',
    roof: 'slate',
    accent: 'brick',
    door: 'sunflower',
    wood: 'oak',
    awning: 'red',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 16 } },
    { p: 'ground', at: [0, 0, -6.5], o: { w: 1.25, d: 3, of: 'paving', layer: 1 } },
    { p: 'flower_bed', at: [2.4, 0, -7.4], o: { w: 2.75, d: 0.75 } },
    { p: 'flower_bed', at: [-2.4, 0, -7.4], o: { w: 2.75, d: 0.75 } },

    // The house under its hat.
    { p: 'block', at: [0, 0, 0], o: { w: 5, d: 5.75, h: 2.75 } },
    { p: 'hat_roof', at: [0, 2.75, 0], o: { style: 'bell', w: 5, d: 5.75, rise: 3, eave: 1.35, courses: 4 } },
    { p: 'chimney', at: [0, 5, 0], o: { w: 0.75, d: 0.75, h: 1.5, pots: 1 } },

    // The shade under the brim.
    { p: 'veranda', at: [0, 0, -2.875], o: { w: 7, out: 1.25, h: 2.5, posts: 4, roof: 'none', floor: 0.25 } },
    { p: 'stairs', at: [0, 0, -4.125], o: { w: 1.5, n: 1, rise: 0.25, skin: 'wood' } },
    { p: 'door', at: [0, 0.25, -2.875], o: { w: 1.25, h: 2.25 } },
    { p: 'window', at: [1.65, 0.9, -2.875], o: { w: 1.25, h: 1.25 } },
    { p: 'window', at: [-1.65, 0.9, -2.875], o: { w: 1.25, h: 1.25 } },

    { p: 'window', at: [2.5, 0.9, 0], turn: 6, o: { w: 1.25, h: 1.25, shutters: true }, row: [2, 2.75] },
    { p: 'window', at: [-2.5, 0.9, 0], turn: 2, o: { w: 1.25, h: 1.25, shutters: true }, row: [2, 2.75] },
    { p: 'door', at: [1.1, 0.1, 2.875], turn: 4, o: { w: 1.5, h: 2.25, glass: 'full' } },
    { p: 'ground', at: [0.4, 0, 4.4], o: { w: 4.5, d: 2.5, of: 'paving', layer: 1 } },
    { p: 'window', at: [-1.2, 0.9, 2.875], turn: 4, o: { w: 1.25, h: 1.25, shutters: true } },
    { p: 'tree_spot', at: [-2.4, 0, 6.5] },
  ],
};
export default recipe;
