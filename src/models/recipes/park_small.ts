import type { Recipe } from '../kit/recipe';

/** The duck pond: one enormous yellow duck and her ducklings on a round pond, a path about it, and a bandstand. */
const recipe: Recipe = {
  v: 1,
  id: 'park_small',
  name: 'Duck pond and bandstand',
  w: 16,
  d: 16,
  paint: { accent: 'verdigris', awning: 'red', sign: 'sunflower', roof: 'verdigris', metal: 'coal' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16 } },
    { p: 'ground', at: [0, 0, -5.5], o: { w: 3, d: 5, of: 'paving', layer: 1 } },
    { p: 'ground', at: [0, 0, 6.25], o: { w: 2, d: 3.5, of: 'paving', layer: 1 } },

    { p: 'civ_pond', at: [0, 0.05, 1], o: { w: 6, d: 5.5, path: 1.25, pads: 0, sides: 12 } },
    { p: 'civ_duck', at: [0.4, 0.2, 1.25], o: { s: 3.5 } },
    { p: 'civ_duck', at: [1.9, 0.25, -0.1], o: { s: 0.75 } },
    { p: 'civ_duck', at: [2.3, 0.25, 1.1], turn: 1, o: { s: 0.75 } },

    {
      p: 'civ_bandstand',
      at: [5.4, 0.05, 5.7],
      o: { r: 1.75, base: 0.4, h: 2, rise: 1.5, sides: 6, rail: false },
    },

    { p: 'flower_bed', at: [0, 0.05, -7.1], o: { w: 2.25, d: 0.75 }, row: [2, 10.2] },
    { p: 'seat', at: [-5.9, 0.1, -2], turn: 6, o: { w: 1.75 } },
    { p: 'seat', at: [5.7, 0.1, -2], turn: 2, o: { w: 1.75 } },
    { p: 'tree_spot', at: [-5.9, 0, 4.4] },
    { p: 'tree_spot', at: [-3.6, 0, 6.6] },
    { p: 'tree_spot', at: [-6.2, 0, -5.2] },
    { p: 'tree_spot', at: [6.4, 0, -5.2] },
  ],
};
export default recipe;
