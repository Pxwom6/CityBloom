import type { Recipe } from '../../kit/recipe';
import { FAIR } from '../../park/colours';

/** The wonky ghost house: its eyes follow you, its tongue is the carpet, and the ghost has a bobble hat on. */
const recipe: Recipe = {
  v: 1,
  id: 'park-haunted',
  name: 'Wonky ghost house',
  w: 20,
  d: 16,
  paint: { ...FAIR, accent: 'plum', door: 'navy' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 20, d: 16, of: 'paving' } },
    { p: 'park_haunted', at: [0, 0.05, 0], o: { w: 9 } },
  ],
};
export default recipe;
