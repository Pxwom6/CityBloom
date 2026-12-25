import type { Recipe } from '../../kit/recipe';
import { FAIR } from '../../park/colours';

/** The dodgems: ten bumper cars that never look where they are going. */
const recipe: Recipe = {
  v: 1,
  id: 'park-dodgems',
  name: 'Dodgems',
  w: 24,
  d: 16,
  paint: FAIR,
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 16, of: 'paving' } },
    { p: 'park_dodgems', at: [0, 0.05, 0], o: { w: 20, d: 12.5 } },
  ],
};
export default recipe;
