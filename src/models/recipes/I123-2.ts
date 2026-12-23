import type { Recipe } from '../kit/recipe';

/**
 * The rocket works: a rocket stands ready in the open bay of a tall white hall, its nose above the roof.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I123-2',
  name: 'Rocket works',
  w: 16,
  d: 24,
  paint: {
    wall: 'mist',
    wall_alt: 'navy',
    roof: 'navy',
    accent: 'marigold',
    sign: 'yellow',
    awning: 'red',
    door: 'marigold',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'paving' } },

    // Two towers and the bay between them.
    { p: 'block', at: [5.5, 0, -2], o: { w: 4, d: 11, h: 12 } },
    { p: 'block', at: [-5.5, 0, -2], o: { w: 4, d: 11, h: 12 } },
    { p: 'block', at: [0, 0, 2.5], o: { w: 7.5, d: 2, h: 12, skin: 'wall_alt' } },
    { p: 'band', at: [5.5, 11.5, -2], o: { w: 4, d: 11, style: 'line', h: 0.5, out: 0.2, skin: 'accent' } },
    { p: 'band', at: [-5.5, 11.5, -2], o: { w: 4, d: 11, style: 'line', h: 0.5, out: 0.2, skin: 'accent' } },

    // The rocket.
    { p: 'turret', at: [0, 0, -3], o: { r: 3, h: 1, sides: 12, skin: 'metal' } },
    { p: 'fac_space_rocket', at: [0, 1, -3], o: { r: 1.75, h: 17, skin: 'trim', nose: 'awning' } },
    { p: 'canopy', at: [0, 9.5, 1.5], o: { w: 1.5, out: 2.75, h: 0.4, skin: 'accent' } },
    { p: 'canopy', at: [0, 5.5, 1.5], o: { w: 1.5, out: 2.75, h: 0.4, skin: 'accent' } },

    // Glass in the towers.
    { p: 'ribbon', at: [5.5, 1.25, -7.5], o: { w: 2.75, h: 2, runs: 2, frame: 'deep' }, up: [4, 2.6] },
    { p: 'ribbon', at: [-5.5, 3.85, -7.5], o: { w: 2.75, h: 2, runs: 2, frame: 'deep' }, up: [3, 2.6] },
    { p: 'door', at: [-5.5, 0.05, -7.5], o: { w: 2, h: 2.75, leaves: 2, glass: 'full' } },
    {
      p: 'window',
      at: [7.5, 1.25, -2],
      turn: 6,
      o: { w: 2.5, h: 2, frame: 'thin' },
      row: [3, 3.1],
      up: [4, 2.6],
    },
    {
      p: 'window',
      at: [-7.5, 1.25, -2],
      turn: 2,
      o: { w: 2.5, h: 2, frame: 'thin' },
      row: [3, 3.1],
      up: [4, 2.6],
    },

    // The low hall behind.
    { p: 'block', at: [0, 0, 6.5], o: { w: 15, d: 6, h: 5 } },
    {
      p: 'fac_shed_roof',
      at: [0, 5, 6.5],
      turn: 2,
      o: { shape: 'arch', w: 6, d: 15, rise: 1.75, verge: 0, seams: 5 },
    },
    { p: 'roll_door', at: [0, 0.05, 9.5], turn: 4, o: { w: 4, h: 4, ribs: 5 } },
    { p: 'window', at: [5, 1.5, 9.5], turn: 4, o: { w: 2.25, h: 2 } },
    { p: 'window', at: [-5, 1.5, 9.5], turn: 4, o: { w: 2.25, h: 2 } },
    { p: 'hedge', at: [5.5, 0, -10], o: { w: 4, d: 1, h: 0.75 } },
    { p: 'hedge', at: [-5.5, 0, -10], o: { w: 2, d: 1, h: 0.75 } },
  ],
};
export default recipe;
