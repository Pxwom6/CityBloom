import type { Recipe } from '../../kit/recipe';
import { FAIR } from '../../park/colours';

/** Seven balloons that would like to be off. */
const recipe: Recipe = {
  v: 1,
  id: 'park-balloons',
  name: 'Balloon stall',
  w: 4,
  d: 4,
  paint: FAIR,
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 4, d: 4, of: 'paving' } },
    { p: 'park_stall', at: [0, 0.05, 0], o: { sells: 'balloons', skin: 'door' } },
  ],
};
export default recipe;
