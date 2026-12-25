import type { Recipe } from '../../kit/recipe';
import { FAIR } from '../../park/colours';

/** The drop tower: a stick of seaside rock with a crown on, and a dozen people going up and down it. */
const recipe: Recipe = {
  v: 1,
  id: 'park-tower',
  name: 'Drop tower',
  w: 12,
  d: 12,
  paint: FAIR,
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 12, d: 12, of: 'paving' } },
    { p: 'park_tower', at: [0, 0.05, 0], o: { h: 24 } },
  ],
};
export default recipe;
