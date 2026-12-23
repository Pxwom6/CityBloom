import type { Recipe } from '../kit/recipe';

/** The barrel flats: a plain, sunny block over a corner shop, with a great wooden water barrel standing on its roof. */
const recipe: Recipe = {
  v: 1,
  id: 'R103-4',
  name: 'Barrel-top flats',
  w: 8,
  d: 16,
  paint: {
    wall: 'periwinkle',
    wall_alt: 'cream',
    roof: 'terracotta',
    accent: 'tomato',
    door: 'tomato',
    metal: 'gunmetal',
    awning: 'red',
    sign: 'yellow',
    wood: 'larch',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 16, of: 'paving' } },
    { p: 'ground', at: [0, 0, 6.4], o: { w: 7.5, d: 2.75, layer: 1 } },

    { p: 'block', at: [0, 0, -5.5], o: { w: 8, d: 1, h: 18.5 } },
    { p: 'block', at: [0, 0, -2.25], o: { w: 7.5, d: 5.5, h: 18.5, top: 'paving' } },
    { p: 'panel', at: [0, 0, -6], o: { w: 8, h: 3.4, out: 0.1, skin: 'wall_alt' } },
    { p: 'block', at: [0, 0, 2.75], o: { w: 5.75, d: 4.5, h: 12.5, top: 'paving' } },
    { p: 'flat_cornice', at: [0, 18, -6], o: { w: 8, h: 0.6, out: 0.4, style: 'shelf' } },
    { p: 'flat_rim', at: [0, 18.5, -2.25], o: { w: 7.5, d: 5.5, h: 0.75 } },
    { p: 'flat_rim', at: [0, 12.5, 2.75], o: { w: 5.75, d: 4.5, h: 0.75, sides: 'all but the front' } },
    { p: 'water_tank', at: [0, 18.5, -2.4], o: { r: 2.25, h: 3.25, legs: 1.75, skin: 'wood', hat: 'roof' } },

    {
      p: 'arched_shop',
      at: [1.75, 0.1, -6.1],
      o: { w: 1.75, h: 2.6, top: 'square', skin: 'accent' },
      row: [2, 1.75],
    },
    { p: 'awning', at: [1.75, 3.3, -6.1], o: { w: 3.75, out: 1.25, drop: 0.7, stripes: 5, edge: 0.3 } },
    { p: 'door', at: [-1.9, 0.1, -6.1], o: { w: 2, h: 2.75, glass: 'over', leaves: 2 } },
    { p: 'produce', at: [1.75, 0, -7.3], o: { w: 1.5, d: 0.75 }, row: [2, 1.75] },

    // Two broad windows a floor, a box of flowers under each.
    { p: 'window', at: [0, 4.1, -6], o: { w: 2.25, h: 1.9, bars: 'middle' }, row: [2, 3.75], up: [5, 3] },
    { p: 'flower_box', at: [1.9, 3.75, -6], o: { w: 2.5, skin: 'trim', flowers: 'awning' }, up: [5, 3] },
    { p: 'flower_box', at: [-1.9, 3.75, -6], o: { w: 2.5, skin: 'trim', flowers: 'sign' }, up: [5, 3] },

    { p: 'window', at: [0, 1.1, 5], turn: 4, o: { w: 1, h: 1.5, frame: 'thin' }, row: [2, 2.75], up: [4, 3] },
    { p: 'window', at: [2.9, 4.1, 2.75], turn: 6, o: { w: 1, h: 1.5, frame: 'thin' }, up: [3, 3] },
    { p: 'window', at: [-2.9, 4.1, 2.75], turn: 2, o: { w: 1, h: 1.5, frame: 'thin' }, up: [3, 3] },
    {
      p: 'window',
      at: [0, 13.1, 0.5],
      turn: 4,
      o: { w: 1, h: 1.5, frame: 'thin' },
      row: [3, 2.25],
      up: [2, 3],
    },
    {
      p: 'window',
      at: [-3.75, 4.1, -2.25],
      turn: 2,
      o: { w: 1, h: 1.5, frame: 'thin' },
      row: [2, 2.5],
      up: [5, 3],
    },
    { p: 'window', at: [3.75, 4.1, -2.25], turn: 6, o: { w: 1, h: 1.5, frame: 'thin' }, up: [5, 3] },
    { p: 'washing', at: [0, 12.6, 3.5], o: { w: 4.5, n: 5 } },
    { p: 'tree_spot', at: [2, 0, 6.5] },
  ],
};
export default recipe;
