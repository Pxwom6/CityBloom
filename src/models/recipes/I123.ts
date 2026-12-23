import type { Recipe } from '../kit/recipe';

/**
 * The car works: a race track runs round its roof with the new cars going round it, and a lawn in the middle.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I123',
  name: 'Car works',
  w: 24,
  d: 32,
  paint: {
    wall: 'white',
    wall_alt: 'navy',
    roof: 'red',
    accent: 'tomato',
    sign: 'yellow',
    awning: 'blue',
    door: 'tomato',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 32, of: 'asphalt' } },

    { p: 'block', at: [0, 0, -0.5], o: { w: 21, d: 26, h: 9, corner: 'cut', r: 5 } },
    {
      p: 'band',
      at: [0, 4.4, -0.5],
      o: { w: 21, d: 26, corner: 'cut', r: 5, style: 'line', h: 0.6, out: 0.2, skin: 'accent' },
    },
    {
      p: 'fac_race_track',
      at: [0, 9, -0.5],
      o: { w: 21.5, d: 26.5, r: 7, lane: 4, wall: 'accent', kerb: 'trim' },
    },

    // Cars on it.
    { p: 'fac_toy_car', at: [-8.6, 9.3, -4], o: { l: 3, skin: 'sign' } },
    { p: 'fac_toy_car', at: [-7.5, 9.3, 2], o: { l: 3, skin: 'accent' } },
    { p: 'fac_toy_car', at: [8, 9.3, 1.5], turn: 4, o: { l: 3, skin: 'awning' } },
    { p: 'fac_toy_car', at: [1, 9.3, 10.4], turn: 6, o: { l: 3, skin: 'trim' } },

    // Glass all round.
    { p: 'ribbon', at: [0, 5.5, -13.5], o: { w: 10, h: 2.5, runs: 4, frame: 'deep' } },
    { p: 'ribbon', at: [3.6, 0.75, -13.5], o: { w: 3.5, h: 3, runs: 2, frame: 'deep', role: 'shop_glass' } },
    { p: 'ribbon', at: [-3.6, 0.75, -13.5], o: { w: 3.5, h: 3, runs: 2, frame: 'deep', role: 'shop_glass' } },
    { p: 'door', at: [0, 0.05, -13.5], o: { w: 2.5, h: 3.5, leaves: 2, glass: 'full' } },
    { p: 'window', at: [10.5, 5.5, -0.5], turn: 6, o: { w: 2.4, h: 2.5, frame: 'deep' }, row: [5, 2.9] },
    { p: 'window', at: [-10.5, 5.5, -0.5], turn: 2, o: { w: 2.4, h: 2.5, frame: 'deep' }, row: [5, 2.9] },
    { p: 'ribbon', at: [10.5, 1.25, -0.5], turn: 6, o: { w: 14.5, h: 2.25, runs: 5, frame: 'deep' } },
    { p: 'ribbon', at: [-10.5, 1.25, -0.5], turn: 2, o: { w: 14.5, h: 2.25, runs: 5, frame: 'deep' } },
    { p: 'ribbon', at: [8, 5.5, -11], turn: 7, o: { w: 5, h: 2.5, runs: 2, frame: 'deep' } },
    { p: 'ribbon', at: [-8, 5.5, -11], turn: 1, o: { w: 5, h: 2.5, runs: 2, frame: 'deep' } },
    { p: 'roll_door', at: [0, 0.05, 12.5], turn: 4, o: { w: 3.5, h: 3.75, ribs: 4 }, row: [2, 4.5] },

    // Cars in the yard.
    { p: 'fac_toy_car', at: [9.5, 0, -13.5], turn: 1, o: { l: 3.5, skin: 'accent' } },
    { p: 'fac_toy_car', at: [-9.5, 0, -13.5], turn: 7, o: { l: 3.5, skin: 'awning' } },
    { p: 'fac_toy_car', at: [6.5, 0, 14], turn: 2, o: { l: 3.25, skin: 'sign' } },
  ],
};
export default recipe;
