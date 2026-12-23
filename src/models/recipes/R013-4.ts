import type { Recipe } from '../kit/recipe';

/** The curly-gabled canal house: tall and narrow, in brick, with a gable that curls up like a wave on each side. */
const recipe: Recipe = {
  v: 1,
  id: 'R013-4',
  name: 'Curly-gabled canal house',
  w: 8,
  d: 16,
  paint: {
    wall: 'lagoon',
    wall_alt: 'cream',
    roof: 'slate',
    accent: 'pine',
    door: 'pine',
    wood: 'walnut',
    awning: 'red',
    sign: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 16 } },
    { p: 'ground', at: [0, 0, -6.35], o: { w: 5.5, d: 3.25, of: 'paving', layer: 1 } },

    { p: 'block', at: [0, 0, -0.25], o: { w: 5.5, d: 8, h: 6.25 } },
    { p: 'curly_gable', at: [0, 6.25, -4], o: { w: 5.5, h: 4, d: 0.5 } },
    {
      p: 'house_roof',
      at: [0, 6.25, 0.15],
      o: { w: 5.5, d: 7.25, rise: 2.75, eave: 0.25, verge: 0.2, courses: 3 },
    },
    { p: 'chimney', at: [1.25, 7.25, 2], o: { w: 0.75, d: 0.75, h: 3, pots: 2, skin: 'wall' } },

    // Tall windows, the tallest lowest; a hoist at the top.
    { p: 'stairs', at: [1.6, 0, -4.25], o: { w: 1.75, n: 3, rise: 0.75, tread: 0.35, skin: 'trim' } },
    { p: 'door', at: [1.6, 0.6, -4.25], o: { w: 1.25, h: 2.5, glass: 'over' } },
    { p: 'window', at: [-0.95, 0.95, -4.25], o: { w: 1.25, h: 2, bars: 'grid' }, row: [2, 1.75] },
    { p: 'window', at: [0, 3.9, -4.25], o: { w: 1.25, h: 1.75, bars: 'cross' }, row: [3, 1.75] },
    { p: 'window', at: [0, 6.6, -4.3], o: { w: 1.25, h: 1.5, top: 'round', shutters: true } },
    { p: 'canopy', at: [0, 8.65, -4.3], o: { w: 1, out: 1, h: 0.25, skin: 'wood' } },
    { p: 'flower_box', at: [-0.95, 0.6, -4.25], o: { w: 3, flowers: 'awning', skin: 'trim' } },

    { p: 'window', at: [2.75, 0.95, -0.25], turn: 6, o: { w: 1.25, h: 1.75 }, row: [2, 3.5], up: [2, 2.95] },
    { p: 'window', at: [-2.75, 0.95, -0.25], turn: 2, o: { w: 1.25, h: 1.75 }, row: [2, 3.5], up: [2, 2.95] },
    { p: 'porch', at: [1.25, 0, 3.75], turn: 4, o: { w: 2, out: 1.25, h: 2.5 } },
    { p: 'door', at: [1.25, 0.25, 3.75], turn: 4, o: { w: 1.25, h: 2.25, glass: 'full' } },
    { p: 'window', at: [-1.25, 0.95, 3.75], turn: 4, o: { w: 1.25, h: 2, bars: 'grid' } },
    {
      p: 'flower_box',
      at: [0, 3.55, 3.75],
      turn: 4,
      o: { w: 1.5, flowers: 'awning', skin: 'trim' },
      row: [2, 2.25],
    },
    { p: 'round_window', at: [0, 7.1, 3.75], turn: 4, o: { r: 0.6 } },
    { p: 'window', at: [0, 3.9, 3.75], turn: 4, o: { w: 1.25, h: 1.75 }, row: [2, 2.25] },
    { p: 'hedge', at: [3.6, 0, 6], turn: 2, o: { w: 3.75, d: 0.5, h: 0.75 } },
    { p: 'tree_spot', at: [-2, 0, 6.5] },
  ],
};
export default recipe;
