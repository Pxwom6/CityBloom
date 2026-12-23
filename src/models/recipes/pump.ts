import type { Recipe } from '../kit/recipe';

/** The giant garden tap, running into a stone basin beside its pump house. */
const recipe: Recipe = {
  v: 1,
  id: 'pump',
  name: 'Giant garden tap',
  w: 16,
  d: 16,
  paint: {
    wall: 'ivory',
    roof: 'verdigris',
    trim: 'snow',
    wall_alt: 'stone',
    sign: 'sunflower',
    accent: 'blue',
    door: 'blue',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'grass' } },
    { p: 'ground', at: [2.5, 0, -1], o: { w: 9.5, d: 13, of: 'paving', layer: 1 } },
    { p: 'util_giant_tap', at: [2.5, 0.1, 0.25], o: { h: 11, basin: 3.5, stone: 'wall_alt' } },
    { p: 'util_lodge', at: [-4.75, 0, 1.25], o: { w: 5, d: 5.5, h: 3.5, rise: 2.5, windows: 2 } },
    { p: 'ground', at: [-5.75, 0, -4.75], o: { w: 1.75, d: 6.5, of: 'paving', layer: 1 } },
    { p: 'hedge', at: [-3, 0.1, -7.25], o: { w: 2.5, h: 0.75 } },
    { p: 'hedge', at: [0, 0.1, 7.25], o: { w: 14, h: 1 } },
    { p: 'tree_spot', at: [-5.5, 0, 6] },
  ],
};
export default recipe;
