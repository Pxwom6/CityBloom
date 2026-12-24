import type { Recipe } from '../../kit/recipe';
import { FAIR } from '../../park/colours';

/** A bench under a lamp, for whoever came with the wobbly ones. */
const recipe: Recipe = {
  v: 1,
  id: 'park-bench',
  name: 'Bench and lamp',
  w: 4,
  d: 4,
  paint: FAIR,
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 4, d: 4, of: 'paving' } },
    { p: 'park_bench', at: [-0.6, 0.05, 0.6], o: { w: 2.2 } },
    { p: 'park_lamp', at: [1.2, 0.05, 0.9], o: { h: 3.6 } },
  ],
};
export default recipe;
