import type { Recipe } from '../kit/recipe';

/**
 * The pumpkin farm: the barn is a pumpkin, and its eyes are lit at night.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I012-3',
  name: 'Pumpkin farm',
  w: 16,
  d: 16,
  paint: {
    wall: 'mint',
    wall_alt: 'white',
    roof: 'plum',
    accent: 'marigold',
    awning: 'red',
    sign: 'yellow',
    door: 'navy',
    metal: 'coal',
    wood: 'oak',
    shop_glass: 'sunflower',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16 } },
    { p: 'work_giant_pumpkin', at: [-2.4, 0, 1.25], o: { r: 5.25, h: 7 } },
    // The way in, beside it.
    { p: 'block', at: [4.9, 0, 1.75], o: { w: 4.75, d: 9, h: 3.25 } },
    {
      p: 'fac_shed_roof',
      at: [4.9, 3.25, 1.75],
      o: { w: 4.75, d: 9, rise: 2.25, eave: 0.35, verge: 0.4, seams: 0 },
    },
    { p: 'barn_door', at: [4.9, 0.05, -2.75], o: { w: 2.5, h: 2.75 } },
    { p: 'window', at: [7.27, 1, 1.75], turn: 6, o: { w: 1.5, h: 1.5 }, row: [3, 2.75] },
    { p: 'window', at: [4.9, 3.4, -2.75], o: { w: 1, h: 1, top: 'arch' } },
    { p: 'window', at: [4.9, 3.4, 6.25], turn: 4, o: { w: 1, h: 1, top: 'arch' } },
    { p: 'barn_door', at: [4.9, 0.05, 6.25], turn: 4, o: { w: 2.5, h: 2.75 } },
    { p: 'ground', at: [4.9, 0, -5.35], o: { w: 3, d: 5, of: 'paving', layer: 1 } },
    // The field.
    {
      p: 'work_crops',
      at: [-2.6, 0, -5.8],
      o: { of: 'pumpkins', n: 4, l: 4, apart: 2.2, h: 1, a: 'accent', b: 'accent', c: 'accent' },
    },
  ],
};
export default recipe;
