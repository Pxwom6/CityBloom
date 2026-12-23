import type { Recipe } from '../kit/recipe';

/**
 * The drum works: the hall is a drum, laced in zigzag from rim to rim, with its sticks laid across the skin.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I112-3',
  name: 'Drum works',
  w: 16,
  d: 24,
  paint: {
    wall: 'tomato',
    wall_alt: 'oat',
    roof: 'verdigris',
    accent: 'navy',
    sign: 'yellow',
    awning: 'blue',
    door: 'sunflower',
    metal: 'gunmetal',
    wood: 'larch',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'asphalt' } },

    // The drum.
    {
      p: 'fac_giant_drum',
      at: [0, 0, -4],
      o: { r: 7.25, h: 7, sides: 16, laces: 1, skin: 'awning', rim: 'sign' },
    },
    { p: 'door', at: [0, 0.05, -11.25], o: { w: 2.25, h: 3.25, top: 'arch', leaves: 2 } },

    // The hall it backs on to.
    { p: 'block', at: [0, 0, 4.5], o: { w: 14.5, d: 9, h: 4.5, skin: 'wall_alt' } },
    {
      p: 'fac_shed_roof',
      at: [0, 4.5, 4.5],
      turn: 2,
      o: { w: 9, d: 14.5, rise: 2, eave: 0.3, verge: 0.2, seams: 5, ends: 'wall_alt' },
    },
    { p: 'window', at: [7.25, 1.25, 5], turn: 6, o: { w: 2, h: 2.25, bars: 'cross' }, row: [2, 3.5] },
    { p: 'window', at: [-7.25, 1.25, 5], turn: 2, o: { w: 2, h: 2.25, bars: 'cross' }, row: [2, 3.5] },
    { p: 'roll_door', at: [3, 0.05, 9], turn: 4, o: { w: 3.5, h: 3.25, ribs: 4 } },
    { p: 'window', at: [-3, 1.25, 9], turn: 4, o: { w: 2, h: 2.25, bars: 'cross' }, row: [2, 3] },

    // Smaller drums.
    {
      p: 'fac_giant_drum',
      at: [-5, 0, 10.4],
      o: { r: 0.8, h: 1.25, sides: 8, laces: 1, sticks: false, skin: 'awning', rim: 'trim' },
    },
    { p: 'crates', at: [0, 0, 10.6], o: { n: 3, size: 1 } },
  ],
};
export default recipe;
