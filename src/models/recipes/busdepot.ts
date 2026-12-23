import type { Recipe } from '../kit/recipe';

/** The giant bus: a yellow bus as big as a hall, its nose to the corner, and buses coming out of doors in its side. */
const recipe: Recipe = {
  v: 1,
  id: 'busdepot',
  name: 'Giant-bus depot',
  w: 32,
  d: 28,
  paint: {
    wall: 'ivory',
    wall_alt: 'stone',
    roof: 'verdigris',
    accent: 'poppy',
    awning: 'lemon',
    sign: 'sunflower',
    door: 'verdigris',
    metal: 'coal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 32, d: 28, of: 'asphalt' } },
    { p: 'ground', at: [-15, 0, 0], o: { w: 2, d: 28, layer: 1 } },

    // The bus itself, two doors in its side and one at its tail.
    {
      p: 'move_big_bus',
      at: [-4.75, 0.05, 6.5],
      o: { l: 18.5, d: 12.5, h: 9.5, panes: 6, skin: 'awning', top: 'trim', band: 'accent', lamp: 'trim' },
    },
    { p: 'roll_door', at: [-7.5, 0.05, 0.25], o: { w: 4.75, h: 4.25, ribs: 4 } },
    { p: 'roll_door', at: [-2, 0.05, 0.25], o: { w: 4.75, h: 4.25, ribs: 4 } },
    { p: 'door', at: [-4.75, 0.05, 12.75], turn: 4, o: { w: 1.5, h: 2.75 } },
    { p: 'window', at: [-4.75, 1.25, 12.75], turn: 4, o: { w: 2, h: 2, frame: 'flat' }, row: [2, 7] },
    { p: 'civ_flag', at: [2.5, 9.5, 10], o: { h: 6, w: 2.25 } },
    // Hatches in its roof.
    {
      p: 'block',
      at: [-4, 9.5, 6.5],
      o: { w: 3.5, d: 5.5, h: 0.5, skin: 'accent', top: 'metal' },
      row: [2, 7],
    },

    // Buses out on the apron.
    { p: 'civ_bays', at: [-3.25, 0.05, -8], o: { n: 5, w: 4, d: 8 } },
    {
      p: 'civ_car',
      at: [-9.25, 0.05, -7.75],
      o: { kind: 'bus', l: 9.5, skin: 'sign', band: 'trim' },
    },
    {
      p: 'civ_car',
      at: [-1.25, 0.05, -7.25],
      o: { kind: 'bus', l: 9.5, skin: 'sign', band: 'trim' },
    },

    // A shelter for the drivers, and something green.
    { p: 'move_cone', at: [6.25, 0.05, -12.5], o: { h: 1.25, skin: 'accent' }, row: [2, 1.75] },
    { p: 'ground', at: [13, 0, -10], o: { w: 6, d: 8, layer: 1 } },
    { p: 'tree_spot', at: [13.5, 0.05, -8.5] },
    { p: 'hedge', at: [13, 0.05, -12.75], o: { w: 5, h: 1 } },
    { p: 'hedge', at: [-15, 0.05, 6], turn: 2, o: { w: 12, h: 1.25 } },
    { p: 'tree_spot', at: [-14.75, 0.05, -11] },
  ],
};
export default recipe;
