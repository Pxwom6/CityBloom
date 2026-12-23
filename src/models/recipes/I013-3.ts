import type { Recipe } from '../kit/recipe';

/**
 * The quilt maker: a patchwork quilt pulled up over the roof, and the sheep that gave the wool.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I013-3',
  name: 'Quilt maker',
  w: 16,
  d: 16,
  paint: {
    wall: 'cream',
    wall_alt: 'lagoon',
    roof: 'slate',
    accent: 'plum',
    awning: 'red',
    sign: 'yellow',
    door: 'plum',
    metal: 'coal',
    wood: 'larch',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16 } },
    { p: 'ground', at: [3.5, 0, -6.25], o: { w: 4, d: 3, of: 'paving', layer: 1 } },
    { p: 'block', at: [0, 0, 1.5], o: { w: 13, d: 11, h: 4.25 } },
    { p: 'band', at: [0, 0, 1.5], o: { w: 13, d: 11, style: 'plinth', h: 0.6, skin: 'trim' } },
    {
      p: 'work_quilt_roof',
      at: [0, 4.25, 1.5],
      o: { w: 13, d: 11, rise: 4.25, eave: 0.9, across: 3, along: 5 },
    },
    { p: 'shopfront', at: [2.75, 0, -4], o: { w: 5.5, h: 3.25, panes: 2, door: 'left' } },
    { p: 'window', at: [-3.25, 1.25, -4], o: { w: 2, h: 2, bars: 'cross' }, row: [2, 2.75] },
    { p: 'fac_giant_button', at: [0, 5.9, -4], o: { r: 1.25, skin: 'accent' } },
    { p: 'window', at: [6.5, 1, 1.5], turn: 6, o: { w: 1.75, h: 1.75 }, row: [3, 3.25] },
    { p: 'window', at: [-6.5, 1, 1.5], turn: 2, o: { w: 1.75, h: 1.75 }, row: [3, 3.25] },
    { p: 'roll_door', at: [2.5, 0.05, 7], turn: 4, o: { w: 3.25, h: 3.25, ribs: 4 } },
    { p: 'round_window', at: [0, 5.75, 7], turn: 4, o: { r: 0.9 } },
    { p: 'window', at: [-3, 1.25, 7], turn: 4, o: { w: 2, h: 1.75 } },
    // The flock.
    { p: 'work_rail_fence', at: [-3.75, 0, -7.4], o: { w: 7.5, n: 4 } },
    { p: 'work_beast', at: [-2, 0, -6], turn: 1, o: { of: 'sheep', s: 1.6 } },
    { p: 'work_beast', at: [-5.25, 0, -6], turn: 3, o: { of: 'sheep', s: 1.6 } },
  ],
};
export default recipe;
