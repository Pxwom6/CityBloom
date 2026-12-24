import type { Recipe } from '../kit/recipe';

/** The storybook cottage: its roof sweeps nearly to the grass over the front door, and its chimney has leant a bit. */
const recipe: Recipe = {
  v: 1,
  id: 'R001',
  name: 'Storybook cottage',
  w: 8,
  d: 16,
  paint: {
    wall: 'cream',
    wall_alt: 'honey',
    roof: 'terracotta',
    accent: 'brick',
    door: 'sunflower',
    wood: 'oak',
    awning: 'red',
    sign: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 16 } },
    { p: 'ground', at: [1.05, 0, -5.5], o: { w: 1.5, d: 5, of: 'paving', layer: 1 } },
    { p: 'hedge', at: [-1.9, 0, -7.5], o: { w: 3.5, d: 0.75, h: 0.75 } },
    { p: 'again_storybook', at: [-0.25, 0, 0.25], o: { w: 6, d: 7, wall: 2.75, ridge: 6, low: 0.9 } },
    { p: 'again_crooked_chimney', at: [-2.35, 2.75, 1.5], o: { w: 0.9, h: 3.5, bend: 0.25 } },

    // A round-headed door under the sweep, one big window beside it and a round one over them.
    { p: 'door', at: [1.05, 0.1, -3.25], o: { w: 1.5, h: 2.25, top: 'arch' } },
    { p: 'window', at: [-1.65, 0.9, -3.25], o: { w: 1.75, h: 1.25, bars: 'cross' } },
    { p: 'flower_box', at: [-1.65, 0.55, -3.25], o: { w: 2, flowers: 'awning' } },
    { p: 'round_window', at: [-0.25, 3.8, -3.25], o: { r: 0.6, bars: 'none' } },

    // The side, and a back to sit out behind.
    { p: 'window', at: [-3.25, 0.9, 0.25], turn: 2, o: { w: 1.25, h: 1.25 }, row: [3, 2.25] },
    { p: 'door', at: [-1.6, 0.1, 3.75], turn: 4, o: { w: 1.25, h: 2.25, glass: 'full' } },
    { p: 'window', at: [0.35, 0.9, 3.75], turn: 4, o: { w: 1.25, h: 1.25 } },
    { p: 'washing', at: [-1, 0, 6.25], o: { w: 4, n: 4 } },
    { p: 'tree_spot', at: [2.75, 0, 6.5] },
  ],
};
export default recipe;
