import type { Recipe } from '../../kit/recipe';
import { FAIR } from '../../park/colours';

/** Two scoops and a cherry, on the roof. */
const recipe: Recipe = {
  v: 1,
  id: 'park-icecream',
  name: 'Ice cream stall',
  w: 4,
  d: 4,
  paint: FAIR,
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 4, d: 4, of: 'paving' } },
    { p: 'park_stall', at: [0, 0.05, 0], o: { sells: 'ice cream', skin: 'frame' } },
  ],
};
export default recipe;
