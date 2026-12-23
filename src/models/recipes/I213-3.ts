import type { Recipe } from '../kit/recipe';

/**
 * The accordion works: two solid ends, one with keys and one with buttons for windows, and a hall of folds
 * squeezed between them.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I213-3',
  name: 'Accordion works',
  w: 24,
  d: 24,
  paint: {
    wall: 'coral',
    wall_alt: 'ivory',
    roof: 'slate',
    accent: 'sunflower',
    awning: 'red',
    sign: 'yellow',
    door: 'navy',
    metal: 'coal',
    wood: 'oak',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'asphalt' } },

    { p: 'tech_bellows', at: [0, 0, -3.25], o: { w: 10, d: 14, h: 8.5, arch: 2.25, n: 7, deep: 1 } },
    { p: 'block', at: [8, 0, -3], o: { w: 6, d: 14.5, h: 10, corner: 'cut', which: 'left', r: 1.25 } },
    { p: 'block', at: [-8, 0, -3], o: { w: 6, d: 14.5, h: 10, corner: 'cut', which: 'right', r: 1.25 } },
    {
      p: 'parapet',
      at: [8, 10, -3],
      o: { w: 6, d: 14.5, corner: 'cut', which: 'left', r: 1.25, h: 0.5, coping: 'accent' },
    },
    {
      p: 'parapet',
      at: [-8, 10, -3],
      o: { w: 6, d: 14.5, corner: 'cut', which: 'right', r: 1.25, h: 0.5, coping: 'accent' },
    },

    // Keys for the right hand, buttons for the left.
    { p: 'tech_wall_keys', at: [7.75, 0.75, -10.25], o: { w: 8.5, h: 3, n: 8, upright: true } },
    { p: 'round_window', at: [-7.75, 5, -10.25], o: { r: 0.8, bars: 'none' }, row: [2, 2], up: [3, 2] },
    { p: 'door', at: [-7.75, 0.05, -10.25], o: { w: 2.25, h: 3, leaves: 2, glass: 'full' } },
    {
      p: 'window',
      at: [11, 1.5, -3],
      turn: 6,
      o: { w: 2.25, h: 2.5, frame: 'deep' },
      row: [3, 3.75],
      up: [2, 4],
    },
    {
      p: 'window',
      at: [-11, 1.5, -3],
      turn: 2,
      o: { w: 2.25, h: 2.5, frame: 'deep' },
      row: [3, 3.75],
      up: [2, 4],
    },
    { p: 'window', at: [8, 5.75, 4.25], turn: 4, o: { w: 2.25, h: 2.5, frame: 'deep' } },
    { p: 'window', at: [-8, 5.75, 4.25], turn: 4, o: { w: 2.25, h: 2.5, frame: 'deep' } },

    // The low hall behind.
    { p: 'block', at: [0, 0, 7.25], o: { w: 21, d: 6, h: 5, skin: 'wall_alt' } },
    { p: 'parapet', at: [0, 5, 7.25], o: { w: 21, d: 6, h: 0.6, skin: 'wall_alt' } },
    { p: 'roll_door', at: [4.5, 0.05, 10.25], turn: 4, o: { w: 4, h: 3.75, ribs: 5 }, row: [2, 5.25] },
    { p: 'window', at: [-5.5, 1.5, 10.25], turn: 4, o: { w: 2.25, h: 2.25, frame: 'deep' }, row: [2, 3.5] },
    { p: 'crates', at: [0, 0, -11], o: { n: 3, size: 1 } },
  ],
};
export default recipe;
