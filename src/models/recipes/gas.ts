import type { Recipe } from '../kit/recipe';

/** The blue flame crown: a clean pale works with a giant gas ring alight on its roof, and two balls of gas. */
const recipe: Recipe = {
  v: 1,
  id: 'gas',
  name: 'Blue flame crown',
  w: 32,
  d: 40,
  paint: {
    wall: 'ivory',
    wall_alt: 'mist',
    roof: 'verdigris',
    trim: 'snow',
    shop_glass: 'blue',
    awning: 'blue',
    sign: 'sunflower',
    accent: 'marigold',
    door: 'blue',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 32, d: 40, of: 'grass' } },
    { p: 'ground', at: [2.5, 0, -15], o: { w: 4, d: 10, of: 'paving', layer: 1 } },
    { p: 'ground', at: [-11.75, 0, -2.5], o: { w: 8.5, d: 20, of: 'paving', layer: 1 } },
    // The works, and the ring it cooks on.
    { p: 'block', at: [2.5, 0, -0.5], o: { w: 21, d: 19, h: 10, corner: 'cut', r: 2.5, top: 'paving' } },
    {
      p: 'band',
      at: [2.5, 8.75, -0.5],
      o: { w: 21, d: 19, corner: 'cut', r: 2.5, h: 1.25, out: 0.5, skin: 'accent' },
    },
    { p: 'util_gas_ring', at: [2.5, 10, -0.5], o: { r: 7.75, h: 7.5, flames: 12 } },
    { p: 'window', at: [2.5, 1.5, -10], o: { w: 2, h: 4, top: 'arch' }, row: [2, 11] },
    { p: 'window', at: [2.5, 2.5, 9], turn: 4, o: { w: 2, h: 5, top: 'arch' }, row: [4, 4.25] },
    { p: 'window', at: [13, 2.5, -0.5], turn: 6, o: { w: 2, h: 5, top: 'arch' }, row: [3, 4.5] },
    { p: 'window', at: [-8, 2.5, -0.5], turn: 2, o: { w: 2, h: 5, top: 'arch' }, row: [3, 4.5] },
    { p: 'door', at: [2.5, 0, -10], o: { w: 3, h: 4, top: 'arch', leaves: 2 } },
    { p: 'util_dial', at: [2.5, 7, -10], o: { r: 1.25, turned: 1 }, row: [2, 11] },
    { p: 'util_dial', at: [2.5, 7, -10], o: { r: 1.25 } },
    // Its gas, and its chimneys.
    { p: 'util_ball_tank', at: [-11.75, 0, -7.5], o: { r: 4, legs: 1.5 } },
    { p: 'util_ball_tank', at: [-11.75, 0, 2.5], o: { r: 4, legs: 1.5 } },
    { p: 'util_striped_stack', at: [-10, 0, 14.5], o: { r: 1.75, h: 30, stripes: 2, sides: 8 } },
    { p: 'util_striped_stack', at: [-4, 0, 14.5], o: { r: 1.75, h: 26, stripes: 2, sides: 8 } },
    { p: 'tree_spot', at: [10, 0, 14.5] },
    { p: 'civ_flag', at: [8.5, 0.1, -16.5], o: { h: 9, w: 2.5 } },
    { p: 'hedge', at: [10, 0.1, -19.25], o: { w: 11, h: 1 } },
    { p: 'hedge', at: [-6, 0.1, -19.25], o: { w: 12, h: 1 } },
    { p: 'tree_spot', at: [-12, 0, -15.5] },
  ],
};
export default recipe;
