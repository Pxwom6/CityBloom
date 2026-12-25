import type { Recipe } from '../../kit/recipe';
import { FAIR } from '../../park/colours';

/** Somewhere to wait: rails that wind, and people who can't. */
const recipe: Recipe = {
  v: 1,
  id: 'park-queue',
  name: 'Queue',
  w: 12,
  d: 4,
  paint: FAIR,
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 12, d: 4, of: 'paving' } },
    { p: 'park_queue', at: [0, 0.05, 0], o: { l: 11, lanes: 2, people: 14 } },
  ],
};
export default recipe;
