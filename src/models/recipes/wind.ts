import type { Recipe } from '../kit/recipe';

/** The toy pinwheel: eight sails of folded paper on a striped stick, as tall as a church, and the keeper's lodge. */
const recipe: Recipe = {
  v: 1,
  id: 'wind',
  name: 'Toy pinwheel',
  w: 16,
  d: 16,
  paint: {
    wall: 'ivory',
    roof: 'verdigris',
    trim: 'snow',
    awning: 'tomato',
    sign: 'sunflower',
    accent: 'teal',
    door: 'blue',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'grass' } },
    { p: 'ground', at: [-4.25, 0, -6.25], o: { w: 1.75, d: 3.5, of: 'paving', layer: 1 } },
    { p: 'heap', at: [0, 0, 2.5], o: { w: 7, d: 6, h: 0.75, skin: 'hedge' } },
    { p: 'util_pinwheel', at: [0, 0.25, 2.5], o: { h: 28.5, r: 7.75, sails: 8, stripes: 5, faces: true } },
    { p: 'util_lodge', at: [-4.75, 0, -2.75], o: { w: 4, d: 3.5, h: 3, windows: 1 } },
    { p: 'fence', at: [4, 0.1, -7.5], o: { w: 7, h: 1 } },
    { p: 'flower_bed', at: [4, 0.1, -6.5], o: { w: 5, d: 1 } },
    { p: 'tree_spot', at: [5.5, 0, -2.5] },
  ],
};
export default recipe;
