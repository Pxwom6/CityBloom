import type { Recipe } from '../kit/recipe';

/** The paper-fan flats: a front folded in and out like paper, one colour from this side and another from that. */
const recipe: Recipe = {
  v: 1,
  id: 'R103-3',
  name: 'Paper-fan flats',
  w: 8,
  d: 16,
  paint: {
    wall: 'lagoon',
    wall_alt: 'cream',
    accent: 'coral',
    door: 'tomato',
    awning: 'red',
    sign: 'yellow',
    metal: 'steel',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 16 } },
    { p: 'ground', at: [-2.5, 0, -6.75], o: { w: 1.75, d: 2.5, of: 'paving', layer: 1 } },
    { p: 'flower_bed', at: [1.25, 0, -7], o: { w: 4.75, d: 0.75 } },

    { p: 'block', at: [0, 0, -5], o: { w: 8, d: 1, h: 18.5, top: 'paving' } },
    { p: 'block', at: [0, 0, -1.5], o: { w: 7.5, d: 6, h: 18.5, top: 'paving' } },
    { p: 'block', at: [0, 0, 3], o: { w: 5.75, d: 3, h: 18.5 } },
    { p: 'panel', at: [0, 0, -5.5], o: { w: 8, h: 3.25, out: 0.1, skin: 'trim' } },
    { p: 'flat_folds', at: [0, 3.5, -5.5], o: { w: 8, h: 15, folds: 3, out: 1.1, storeys: 5 } },
    { p: 'flat_rim', at: [0, 18.5, -1.5], o: { w: 7.5, d: 6, h: 0.75, sides: 'all but the front' } },

    { p: 'door', at: [-2.5, 0.1, -5.6], o: { w: 1.75, h: 2.5, glass: 'over', leaves: 2 } },
    { p: 'window', at: [1.25, 0.8, -5.6], o: { w: 1.75, h: 1.75 }, row: [2, 2.5] },

    {
      p: 'window',
      at: [0, 1.1, 4.5],
      turn: 4,
      o: { w: 1, h: 1.5, frame: 'thin' },
      row: [2, 3.75],
      up: [6, 3],
    },
    // The stairs climb the back in a pale strip, with a window at each landing and a door at the foot.
    { p: 'block', at: [0, 0, 4.5], o: { w: 1.75, d: 1, h: 19.75, skin: 'wall_alt', top: 'accent' } },
    { p: 'door', at: [0, 0, 5], turn: 4, o: { w: 1, h: 2.25 } },
    { p: 'window', at: [0, 3.25, 5], turn: 4, o: { w: 0.75, h: 1.25, frame: 'flat' }, up: [6, 2.75] },
    { p: 'window', at: [2.9, 4.1, 3], turn: 6, o: { w: 1, h: 1.5, frame: 'thin' }, up: [5, 3] },
    { p: 'window', at: [-2.9, 4.1, 3], turn: 2, o: { w: 1, h: 1.5, frame: 'thin' }, up: [5, 3] },
    {
      p: 'window',
      at: [-3.75, 4.1, -1.5],
      turn: 2,
      o: { w: 1, h: 1.5, frame: 'thin' },
      row: [2, 2.75],
      up: [5, 3],
    },
    { p: 'window', at: [3.75, 4.1, -1.5], turn: 6, o: { w: 1, h: 1.5, frame: 'thin' }, up: [5, 3] },
    { p: 'block', at: [1.5, 18.5, 1], o: { w: 2.5, d: 3, h: 2.5, skin: 'accent', top: 'paving' } },
    { p: 'parasol', at: [-1.75, 18.5, -2.5], o: { r: 1 } },
    { p: 'washing', at: [0, 0, 6.5], o: { w: 5, n: 5 } },
    { p: 'tree_spot', at: [3, 0, 6.6] },
  ],
};
export default recipe;
