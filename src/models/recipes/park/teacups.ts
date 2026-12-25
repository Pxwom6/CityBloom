import type { Recipe } from '../../kit/recipe';
import { FAIR } from '../../park/colours';

/** The teacups: six cups that spin on a floor that turns, round the pot that poured them. */
const recipe: Recipe = {
  v: 1,
  id: 'park-teacups',
  name: 'Teacups',
  w: 16,
  d: 16,
  paint: FAIR,
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'paving' } },
    { p: 'park_teacups', at: [0, 0.05, 0], o: { r: 7 } },
  ],
};
export default recipe;
