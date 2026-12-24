import type { Recipe } from '../kit/recipe';

/** The flying-saucer house: a round house of windows that landed on three legs and stayed, with a pool for its landing lights. */
const recipe: Recipe = {
  v: 1,
  id: 'R021-2',
  name: 'Flying-saucer house',
  w: 8,
  d: 16,
  paint: {
    wall: 'white',
    wall_alt: 'white',
    roof: 'slate',
    accent: 'gravel',
    door: 'sunflower',
    wood: 'oak',
    awning: 'blue',
    sign: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 16 } },
    { p: 'ground', at: [0, 0, -4.75], o: { w: 1.5, d: 6.5, of: 'paving', layer: 1 } },
    { p: 'again_saucer', at: [0, 0, 0], o: { r: 3.75, legs: 2.25, h: 3 } },
    { p: 'door', at: [0, 0.05, -1.05], o: { w: 1, h: 2, glass: 'full' } },
    { p: 'ground', at: [-1.25, 0, 5.75], o: { w: 4.5, d: 3.5, of: 'paving', layer: 1 } },
    { p: 'ground', at: [-1.25, 0, 5.75], o: { w: 3.5, d: 2.5, of: 'water', layer: 2 } },
    { p: 'topiary', at: [2.6, 0, -6.6], o: { shape: 'ball', r: 0.75, h: 1.5 } },
    { p: 'topiary', at: [-2.6, 0, -6.6], o: { shape: 'ball', r: 0.75, h: 1.5 } },
    { p: 'tree_spot', at: [2.75, 0, 6] },
  ],
};
export default recipe;
