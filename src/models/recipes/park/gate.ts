import type { Recipe } from '../../kit/recipe';
import { FAIR } from '../../park/colours';

/** The way in: two towers with hats on, a star, and turnstiles that turn. */
const recipe: Recipe = {
  v: 1,
  id: 'park-gate',
  name: 'Park gate',
  w: 16,
  d: 4,
  paint: FAIR,
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 4, of: 'paving' } },
    { p: 'park_gate', at: [0, 0.05, 0], o: { w: 15 } },
  ],
};
export default recipe;
