import type { Recipe } from '../kit/recipe';

/**
 * The button works: two gabled halls side by side, a button as big as a cartwheel sewn on the front of each,
 * and piles of buttons in the yard.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I111',
  name: 'Button works',
  w: 16,
  d: 24,
  paint: {
    wall: 'lagoon',
    wall_alt: 'white',
    roof: 'terracotta',
    accent: 'tomato',
    sign: 'coral',
    awning: 'navy',
    door: 'navy',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'asphalt' } },

    // Two halls.
    { p: 'block', at: [0, 0, -1.25], o: { w: 14.75, d: 18, h: 5.25 } },
    {
      p: 'band',
      at: [0, 0, -1.25],
      o: { w: 14.75, d: 18, style: 'plinth', h: 0.9, out: 0.15, skin: 'wall_alt' },
    },
    {
      p: 'fac_shed_roof',
      at: [3.7, 5.25, -1.25],
      o: { w: 7.35, d: 18, rise: 3, eave: 0, verge: 0.4, seams: 5, on: 'lights', n: 3 },
    },
    {
      p: 'fac_shed_roof',
      at: [-3.7, 5.25, -1.25],
      o: { w: 7.35, d: 18, rise: 3, eave: 0, verge: 0.4, seams: 5, on: 'lights', n: 3 },
    },
    { p: 'fac_giant_button', at: [3.7, 5.35, -10.25], o: { r: 1.75, skin: 'sign', stitch: 'trim' } },
    { p: 'fac_giant_button', at: [-3.7, 5.35, -10.25], o: { r: 1.75, skin: 'accent', stitch: 'trim' } },

    // The front: goods on the left, people on the right.
    { p: 'roll_door', at: [3.7, 0.05, -10.25], o: { w: 3.5, h: 3, ribs: 4 } },
    { p: 'pier', at: [0, 0, -10.25], o: { w: 0.75, h: 5.25, out: 0.3 } },
    { p: 'door', at: [-1.95, 0.05, -10.25], o: { w: 1.5, h: 2.5, glass: 'light' } },
    { p: 'window', at: [-5, 1.2, -10.25], o: { w: 2.75, h: 1.75, bars: 'grid' } },

    // The sides and the back.
    { p: 'window', at: [7.375, 1.75, -1.25], turn: 6, o: { w: 2, h: 2, bars: 'cross' }, row: [5, 3.4] },
    { p: 'window', at: [-7.375, 1.75, -1.25], turn: 2, o: { w: 2, h: 2, bars: 'cross' }, row: [5, 3.4] },
    { p: 'roll_door', at: [-3.7, 1, 7.75], turn: 4, o: { w: 3, h: 3, ribs: 4 } },
    { p: 'dock', at: [-3.7, 0, 7.75], turn: 4, o: { w: 5, out: 1.5, h: 1 } },
    { p: 'door', at: [3.7, 0.05, 7.75], turn: 4, o: { w: 1.5, h: 2.5, glass: 'none' } },

    // Buttons, by the pile.
    { p: 'fac_button_pile', at: [5.75, 0, 9.75], o: { r: 1.05, n: 4, skin: 'accent', second: 'sign' } },
    { p: 'fac_button_pile', at: [2.75, 0, 10], o: { r: 1, n: 2, skin: 'sign', second: 'awning' } },
    { p: 'crates', at: [-6.25, 0, 10.25], o: { n: 3, size: 1 } },
  ],
};
export default recipe;
