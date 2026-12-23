import type { Recipe } from '../kit/recipe';

/**
 * The robot works: the tower between its two halls is a robot, eyes alight, arms at its sides, with the way in
 * between its feet.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I122',
  name: 'Robot works',
  w: 24,
  d: 24,
  paint: {
    wall: 'white',
    wall_alt: 'periwinkle',
    roof: 'periwinkle',
    accent: 'marigold',
    sign: 'yellow',
    awning: 'navy',
    door: 'marigold',
    metal: 'gunmetal',
    shop_glass: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'paving' } },

    // Two halls.
    { p: 'block', at: [0, 0, 3.5], o: { w: 22, d: 13, h: 5 } },
    {
      p: 'fac_shed_roof',
      at: [0, 5, 3.5],
      turn: 2,
      o: { shape: 'arch', w: 13, d: 22, rise: 2.25, verge: 0.3, seams: 6 },
    },
    { p: 'ribbon', at: [7.75, 1, -3], o: { w: 5.5, h: 2.75, runs: 3, frame: 'deep' } },
    { p: 'ribbon', at: [-7.75, 1, -3], o: { w: 5.5, h: 2.75, runs: 3, frame: 'deep' } },
    { p: 'ribbon', at: [11, 1.5, 3.5], turn: 6, o: { w: 9, h: 2, runs: 3, frame: 'thin' } },
    { p: 'ribbon', at: [-11, 1.5, 3.5], turn: 2, o: { w: 9, h: 2, runs: 3, frame: 'thin' } },
    { p: 'dock', at: [0, 0, 10], turn: 4, o: { w: 10, out: 1.5, h: 1 } },
    { p: 'roll_door', at: [0, 1, 10], turn: 4, o: { w: 3.25, h: 3.25, ribs: 4 }, row: [2, 4.5] },

    // The robot.
    { p: 'block', at: [0, 0, -4], o: { w: 7.5, d: 6.5, h: 10, skin: 'trim' } },
    { p: 'band', at: [0, 4.25, -4], o: { w: 7.5, d: 6.5, style: 'line', h: 0.5, out: 0.2, skin: 'accent' } },
    {
      p: 'fac_robot_head',
      at: [0, 10, -4],
      o: { w: 6.5, h: 5, d: 5, neck: 0.75, skin: 'trim', ears: 'accent' },
    },
    {
      p: 'fac_robot_arm',
      at: [3.75, 9, -4],
      turn: 6,
      flip: true,
      o: { l: 8.5, r: 0.9, bend: 2.5, skin: 'metal' },
    },
    { p: 'fac_robot_arm', at: [-3.75, 9, -4], turn: 2, o: { l: 8.5, r: 0.9, bend: 2.5, skin: 'metal' } },
    { p: 'panel', at: [0, 5.5, -7.25], o: { w: 5, h: 3.5, out: 0.2, skin: 'metal' } },
    { p: 'window', at: [0, 5.9, -7.45], o: { w: 1.1, h: 1.1, frame: 'flat' }, row: [3, 1.5], up: [2, 1.5] },
    { p: 'door', at: [0, 0.05, -7.25], o: { w: 2.5, h: 3, leaves: 2, glass: 'full' } },

    { p: 'hedge', at: [8, 0, -8.5], o: { w: 5, d: 1, h: 0.75 } },
    { p: 'hedge', at: [-8, 0, -8.5], o: { w: 5, d: 1, h: 0.75 } },
    { p: 'crates', at: [8.5, 0, 11], o: { n: 3, size: 1, skin: 'accent' } },
  ],
};
export default recipe;
