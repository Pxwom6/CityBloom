import type { Recipe } from '../../kit/recipe';
import { FAIR } from '../../park/colours';

/** Popcorn, out of a tub as big as the stall. */
const recipe: Recipe = {
  v: 1,
  id: 'park-popcorn',
  name: 'Popcorn stall',
  w: 4,
  d: 4,
  paint: FAIR,
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 4, d: 4, of: 'paving' } },
    { p: 'park_stall', at: [0, 0.05, 0], o: { sells: 'popcorn' } },
  ],
};
export default recipe;
