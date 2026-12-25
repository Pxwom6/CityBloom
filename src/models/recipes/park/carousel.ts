import type { Recipe } from '../../kit/recipe';
import { FAIR } from '../../park/colours';

/** The carousel: gallopers going up and down under a striped tent. */
const recipe: Recipe = {
  v: 1,
  id: 'park-carousel',
  name: 'Carousel',
  w: 16,
  d: 16,
  paint: FAIR,
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'paving' } },
    { p: 'park_carousel', at: [0, 0.05, 0], o: { r: 6.5 } },
  ],
};
export default recipe;
