import type { Recipe } from '../kit/recipe';

/** The hard-hat works: eight walls and three doors under a giant yellow hard hat, a cement mixer and heaps beside it. */
const recipe: Recipe = {
  v: 1,
  id: 'works',
  name: 'Hard-hat works',
  w: 36,
  d: 32,
  paint: {
    wall: 'ivory',
    wall_alt: 'stone',
    roof: 'verdigris',
    accent: 'blue',
    awning: 'poppy',
    sign: 'lemon',
    door: 'poppy',
    metal: 'gunmetal',
    wood: 'crust',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 36, d: 32, of: 'asphalt' } },

    // The workshop under its hat.
    { p: 'turret', at: [-6, 0, 3.75], o: { r: 8, h: 5.5, sides: 8, skin: 'wall' } },
    {
      p: 'move_hard_hat',
      at: [-6, 5.25, 3.75],
      o: { r: 9.75, h: 8.5, brim: 1.25, sides: 14, skin: 'sign', band: 'trim' },
    },
    { p: 'shopfront', at: [-6, 0.05, -4.25], o: { w: 5, h: 3.75, panes: 2, door: 'middle', skin: 'trim' } },
    { p: 'roll_door', at: [-11.65, 0.05, -1.9], turn: 1, o: { w: 4.75, h: 4.25, ribs: 4 } },
    { p: 'roll_door', at: [-0.35, 0.05, -1.9], turn: 7, o: { w: 4.75, h: 4.25, ribs: 4 } },
    { p: 'window', at: [-14, 1.5, 3.75], turn: 2, o: { w: 3, h: 2.25, frame: 'flat', bars: 'middle' } },
    {
      p: 'shopfront',
      at: [2, 0.05, 3.75],
      turn: 6,
      o: { w: 5, h: 3.5, panes: 2, door: 'left', skin: 'trim' },
    },
    { p: 'window', at: [-11.65, 1.5, 9.4], turn: 3, o: { w: 3, h: 2.25, frame: 'flat', bars: 'middle' } },
    { p: 'window', at: [-0.35, 1.5, 9.4], turn: 5, o: { w: 3, h: 2.25, frame: 'flat', bars: 'middle' } },
    { p: 'window', at: [-6, 1.5, 11.75], turn: 4, o: { w: 3, h: 2.25, frame: 'flat', bars: 'middle' } },

    // The mixer, and bays of grit, sand and salt along the back.
    {
      p: 'move_mixer',
      at: [11, 0.05, -3.5],
      turn: 7,
      o: { s: 10, skin: 'accent', second: 'trim', frame: 'awning' },
    },
    { p: 'block', at: [10.5, 0, 14], o: { w: 14.5, d: 1, h: 2.5, skin: 'wall_alt', top: 'wall' } },
    {
      p: 'block',
      at: [10.5, 0, 10.5],
      o: { w: 1, d: 7, h: 2.5, skin: 'wall_alt', top: 'wall' },
      row: [4, 4.5],
    },
    { p: 'heap', at: [15, 0, 10.5], o: { w: 3.75, d: 5.5, h: 2.75, skin: 'wood' } },
    { p: 'heap', at: [10.5, 0, 10.5], o: { w: 3.75, d: 5.5, h: 3, skin: 'metal' } },
    { p: 'heap', at: [6, 0, 10.5], o: { w: 3.75, d: 5.5, h: 2.5, skin: 'accent' } },

    // Out on the yard: two ploughs and their cones.
    { p: 'move_lorry', at: [-13, 0.05, -9.5], o: { kind: 'plough', l: 8, load: 'wood', second: 'sign' } },
    { p: 'move_lorry', at: [1.25, 0.05, -9.5], o: { kind: 'plough', l: 8, load: 'wood', second: 'sign' } },
    { p: 'move_cone', at: [15, 0.05, -13], o: { h: 4.5, skin: 'awning' } },
    { p: 'move_cone', at: [10.25, 0.05, -14.5], o: { h: 1.5, skin: 'awning' }, row: [2, 2.5] },
    { p: 'move_yard_lamp', at: [5, 0.05, -5], o: { h: 6, s: 1.25 } },
    { p: 'move_yard_lamp', at: [-16.5, 0.05, -13.5], o: { h: 6, s: 1.25 } },
    { p: 'civ_flag', at: [-6, 0.05, -14.5], o: { h: 9, w: 2.25 } },
    { p: 'ground', at: [-6, 0, 14.75], o: { w: 14, d: 2.5, layer: 1 } },
    { p: 'hedge', at: [-6, 0.05, 15], o: { w: 12, h: 1 } },
  ],
};
export default recipe;
