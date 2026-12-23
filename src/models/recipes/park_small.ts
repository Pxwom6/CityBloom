import type { Recipe } from '../kit/recipe';

/** The daisy pond: a round pond in the middle of a flower laid in coloured paving, an enormous yellow duck on it, her ducklings, and a striped bandstand. */
const recipe: Recipe = {
  v: 1,
  id: 'park_small',
  name: 'Daisy pond and bandstand',
  w: 16,
  d: 16,
  paint: {
    accent: 'flamingo',
    awning: 'red',
    sign: 'sunflower',
    roof: 'verdigris',
    metal: 'coal',
    wood: 'larch',
    trim: 'white',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16 } },
    { p: 'ground', at: [0, 0, -5.5], o: { w: 2, d: 5, of: 'paving', layer: 1 } },
    { p: 'ground', at: [0, 0, 6.25], o: { w: 1.75, d: 3.5, of: 'paving', layer: 1 } },
    { p: 'civ_pond', at: [0, 0.05, 1], o: { w: 6, d: 5.75, path: 0.75, pads: 0, sides: 12 } },
    { p: 'again_petal_beds', at: [0, 0.05, 1], o: { from: 3.9, to: 6.6, n: 12, a: 'accent', b: 'sign' } },
    { p: 'civ_duck', at: [0.4, 0.2, 1.25], o: { s: 3.5 } },
    { p: 'again_ducklings', at: [0.7, 0.3, -0.6], o: { n: 3, s: 0.85, apart: 1.2 } },
    { p: 'again_bandstand', at: [5.8, 0.05, 5.85], o: { r: 1.6, h: 2.25, rise: 1.75 } },
    { p: 'seat', at: [-5.9, 0.1, -2], turn: 6, o: { w: 1.75 } },
    { p: 'seat', at: [5.7, 0.1, -2], turn: 2, o: { w: 1.75 } },
    { p: 'tree_spot', at: [-6.3, 0, 6.4] },
    { p: 'tree_spot', at: [-6.4, 0, -5.9] },
    { p: 'tree_spot', at: [6.4, 0, -5.9] },
  ],
};
export default recipe;
