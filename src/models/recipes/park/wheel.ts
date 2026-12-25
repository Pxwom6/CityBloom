import type { Recipe } from '../../kit/recipe';
import { FAIR } from '../../park/colours';

/** The sunflower wheel: people go round in flower pots, and the flower smiles at everybody. */
const recipe: Recipe = {
  v: 1,
  id: 'park-wheel',
  name: 'Sunflower wheel',
  w: 20,
  d: 12,
  paint: FAIR,
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 20, d: 12, of: 'paving' } },
    { p: 'park_wheel', at: [0, 0.05, 0], o: { r: 6 } },
  ],
};
export default recipe;
