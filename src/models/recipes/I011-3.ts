import type { Recipe } from '../kit/recipe';

/**
 * The flower farm: rows of flowers in stripes from the road to a little barn at the back.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I011-3',
  name: 'Flower farm',
  w: 16,
  d: 16,
  paint: {
    wall: 'white',
    wall_alt: 'cream',
    roof: 'terracotta',
    accent: 'coral',
    awning: 'red',
    sign: 'yellow',
    door: 'teal',
    metal: 'sunflower',
    wood: 'plum',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16 } },
    {
      p: 'work_crops',
      at: [2.8, 0, -3.1],
      o: { of: 'flowers', n: 6, l: 8.75, apart: 1.55, h: 1, a: 'accent', b: 'metal', c: 'wood' },
    },
    {
      p: 'work_crops',
      at: [-5.6, 0, 0],
      o: { of: 'flowers', n: 2, l: 15, apart: 1.7, h: 1, a: 'trim', b: 'accent' },
    },
    { p: 'ground', at: [-3, 0, 0], o: { w: 1.5, d: 15.5, of: 'paving', layer: 1 } },
    // The barn.
    { p: 'block', at: [2.75, 0, 4.75], o: { w: 9, d: 5.25, h: 3 } },
    {
      p: 'fac_shed_roof',
      at: [2.75, 3, 4.75],
      turn: 2,
      o: { w: 5.25, d: 9, rise: 2.25, eave: 0.4, verge: 0.3, seams: 0 },
    },
    { p: 'barn_door', at: [0.5, 0.05, 2.1], o: { w: 2.5, h: 2.5 } },
    { p: 'window', at: [4.75, 1, 2.1], o: { w: 1.5, h: 1.25, bars: 'cross' }, row: [2, 2.6] },
    { p: 'barn_door', at: [-1.75, 0.05, 4.75], turn: 2, o: { w: 2.25, h: 2.5 } },
    { p: 'window', at: [7.25, 1, 4.75], turn: 6, o: { w: 1.5, h: 1.25 } },
    { p: 'door', at: [2.75, 0.05, 7.4], turn: 4, o: { w: 1.5, h: 2.25, glass: 'none' } },
    { p: 'window', at: [2.75, 1, 7.4], turn: 4, o: { w: 1.5, h: 1.25 }, row: [2, 5.5] },
    { p: 'window', at: [7.25, 3, 4.75], turn: 6, o: { w: 1, h: 1 } },
    { p: 'crates', at: [-0.75, 0, 0.9], turn: 7, o: { n: 2, size: 0.8, skin: 'accent' } },
  ],
};
export default recipe;
