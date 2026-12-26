import type { Recipe } from '../../kit/recipe';
import { FAIR } from '../../park/colours';

/** The helter-skelter: up the stairs inside, and down round the outside on a mat. */
const recipe: Recipe = {
  v: 1,
  id: 'park-slide',
  name: 'Helter-skelter',
  w: 12,
  d: 12,
  paint: FAIR,
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 12, d: 12, of: 'paving' } },
    { p: 'park_slide', at: [0, 0.05, 0], o: { h: 9.5 } },
  ],
};
export default recipe;
