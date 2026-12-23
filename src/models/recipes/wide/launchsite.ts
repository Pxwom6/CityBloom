import type { Recipe } from '../../kit/recipe';

/** The toy-rocket launch site: a round white rocket with red fins by its red tower, fuel in tanks painted as planets. */
const recipe: Recipe = {
  v: 1,
  id: 'launchsite',
  name: 'Toy-rocket launch site',
  w: 112,
  d: 112,
  paint: {
    wall: 'ivory',
    wall_alt: 'stone',
    roof: 'verdigris',
    accent: 'blue',
    awning: 'poppy',
    sign: 'sunflower',
    door: 'plum',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'move_field', at: [0, 0, 0], o: { w: 112, d: 112, of: 'grass' } },
    { p: 'move_field', at: [-4, 0, -34], o: { w: 9, d: 44, of: 'asphalt', up: 0.15 } },
    { p: 'move_field', at: [4, 0, 14], o: { w: 40, d: 12, of: 'paving', up: 0.15 } },

    // The pad, the rocket and its tower.
    { p: 'move_field', at: [27, 0, 14], o: { w: 38, d: 38, of: 'paving', up: 0.6 } },
    { p: 'move_turntable', at: [25, 0.6, 14], o: { r: 13, w: 7, turn: 2, deck: 'metal' } },
    { p: 'move_toy_rocket', at: [25, 0.9, 14], o: { h: 54, r: 7 } },
    { p: 'move_launch_tower', at: [41, 0.6, 14], o: { h: 48, w: 7, reach: 5.5, arms: 2 } },

    // The hall it was built in.
    { p: 'block', at: [-32, 0, 16], o: { w: 32, d: 32, h: 32 } },
    { p: 'hip_roof', at: [-32, 32, 16], o: { w: 32, d: 32, rise: 7, eave: 1, courses: 1 } },
    { p: 'civ_badge', at: [-32, 23, 0], o: { shape: 'star', s: 11, out: 0.6, skin: 'sign' } },
    { p: 'civ_badge', at: [-16, 23, 16], turn: 6, o: { shape: 'star', s: 11, out: 0.6, skin: 'sign' } },
    { p: 'civ_badge', at: [-32, 23, 32], turn: 4, o: { shape: 'star', s: 11, out: 0.6, skin: 'sign' } },
    { p: 'civ_badge', at: [-48, 23, 16], turn: 2, o: { shape: 'star', s: 11, out: 0.6, skin: 'sign' } },
    { p: 'band', at: [-32, 15, 16], o: { w: 32, d: 32, style: 'line', h: 1, out: 0.2, skin: 'accent' } },
    { p: 'move_arch_door', at: [-16, 0.1, 16], turn: 6, o: { w: 9, h: 13, skin: 'accent' } },
    { p: 'window', at: [-32, 6, 32], turn: 4, o: { w: 4, h: 5, frame: 'flat', bars: 'cross' }, row: [4, 7] },
    { p: 'window', at: [-48, 6, 16], turn: 2, o: { w: 4, h: 5, frame: 'flat', bars: 'cross' }, row: [4, 7] },
    { p: 'move_arch_door', at: [-32, 0.1, 0], o: { w: 12, h: 14, skin: 'accent' } },

    // Mission control, and the tanks.
    { p: 'block', at: [18, 0, -38], o: { w: 26, d: 13, h: 7, corner: 'round', r: 4 } },
    { p: 'ribbon', at: [18, 2.5, -44.5], o: { w: 17, h: 3, runs: 5, frame: 'flat', role: 'shop_glass' } },
    { p: 'dome', at: [11.5, 7, -38], o: { r: 5, h: 4.5, sides: 12 } },
    { p: 'move_planet', at: [47, 0.1, -38], o: { r: 5, up: 2 } },
    {
      p: 'move_planet',
      at: [47.5, 0.1, -23.5],
      o: { r: 3.5, up: 1.5, ring: false, skin: 'accent', second: 'trim' },
    },
    {
      p: 'move_planet',
      at: [46.5, 0.1, -12.5],
      o: { r: 4.25, up: 1.75, ring: false, skin: 'awning', second: 'sign' },
    },
    {
      p: 'ribbon',
      at: [18, 2.5, -31.5],
      turn: 4,
      o: { w: 17, h: 3, runs: 5, frame: 'flat', role: 'shop_glass' },
    },
    { p: 'door', at: [6, 0.1, -38], turn: 2, o: { w: 2.5, h: 3.25, leaves: 2 } },
    { p: 'off_dish', at: [24, 9, -36.5], o: { r: 5, arm: 1.5 } },
    { p: 'move_post', at: [24, 7, -36], o: { w: 1, h: 3.5, skin: 'metal' } },
    { p: 'move_field', at: [-24, 0, -34], o: { w: 30, d: 18, of: 'asphalt', up: 0.15 } },
    { p: 'civ_bays', at: [-24, 0.1, -38.5], o: { n: 10 } },
    { p: 'civ_bays', at: [-24, 0.1, -29.5], o: { n: 10 } },
    { p: 'move_small_car', at: [-26.8, 0.15, -38.5], o: { l: 4, skin: 'awning' }, row: [3, 8.4] },
    { p: 'move_small_car', at: [-24, 0.15, -29.5], o: { l: 4, skin: 'accent' }, row: [2, 11.2] },
    { p: 'hedge', at: [-31, 0.1, -53], o: { w: 18, h: 1.5 }, row: [2, 20] },
    { p: 'hedge', at: [31, 0.1, -53], o: { w: 18, h: 1.5 }, row: [2, 20] },
    { p: 'tree_spot', at: [-50, 0.1, -50] },
    { p: 'tree_spot', at: [-52, 0.1, -4] },
    { p: 'tree_spot', at: [27, 0.1, 47], row: [2, 14] },
    { p: 'move_yard_lamp', at: [27, 0.6, -2.5], o: { h: 7, s: 1.75 }, row: [2, 30] },
    { p: 'tree_spot', at: [-49, 0.1, -20] },
    { p: 'tree_spot', at: [50, 0.1, 49] },
    { p: 'tree_spot', at: [2, 0.1, 47] },
    { p: 'tree_spot', at: [-30, 0.1, 49] },
    { p: 'civ_flag', at: [-4, 0.1, -52], o: { h: 12, w: 4 }, row: [2, 14] },
  ],
};
export default recipe;
