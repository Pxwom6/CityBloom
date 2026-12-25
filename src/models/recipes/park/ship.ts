import type { Recipe } from '../../kit/recipe';
import { FAIR } from '../../park/colours';

/** The swing ship: HMS Quack, with a duck in a top hat at the prow. */
const recipe: Recipe = {
  v: 1,
  id: 'park-ship',
  name: 'Swing ship',
  w: 20,
  d: 12,
  paint: FAIR,
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 20, d: 12, of: 'paving' } },
    { p: 'park_ship', at: [0, 0.05, 0], o: { l: 11, h: 9.5 } },
  ],
};
export default recipe;
