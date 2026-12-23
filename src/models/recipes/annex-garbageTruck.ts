import type { Recipe } from '../kit/recipe';

/** The bin-lid garage: a bin lorry backed in under a roof like the lid of a bin, ready to go. */
const recipe: Recipe = {
  v: 1,
  id: 'annex-garbageTruck',
  name: 'Bin-lid garage',
  w: 9,
  d: 8,
  paint: {
    wall: 'brick',
    roof: 'verdigris',
    trim: 'snow',
    accent: 'leaf',
    sign: 'sunflower',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 9, d: 8, of: 'asphalt' } },
    { p: 'block', at: [0, 0, 0.75], o: { w: 7, d: 5, h: 4.5 } },
    { p: 'util_lid_roof', at: [0, 4.5, 0.75], o: { w: 7, d: 5, rise: 1.75 } },
    { p: 'panel', at: [0, 0, -1.75], o: { w: 4, h: 3.75, out: 0.1, skin: 'metal' } },
    { p: 'util_bin_lorry', at: [0, 0.1, -0.75], o: { l: 6 } },
    { p: 'window', at: [0, 1.5, 3.25], turn: 4, o: { w: 1.25, h: 1.5 }, row: [2, 3.5] },
  ],
};
export default recipe;
