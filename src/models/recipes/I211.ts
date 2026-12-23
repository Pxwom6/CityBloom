import type { Recipe } from '../kit/recipe';

/**
 * The dice works: the office is a die, its spots round windows, and the hall beside it has a dice tray for a roof.
 * No other of the big works stands so often, so it is a plain cube in a cheerful colour.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I211',
  name: 'Dice works',
  w: 24,
  d: 24,
  paint: {
    wall: 'periwinkle',
    wall_alt: 'white',
    roof: 'slate',
    accent: 'poppy',
    awning: 'blue',
    sign: 'yellow',
    door: 'navy',
    metal: 'gunmetal',
    wood: 'oak',
    grass: 'leaf',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'asphalt' } },

    // The die, on a step.
    { p: 'block', at: [4.75, 0, -4.25], o: { w: 12.5, d: 12.5, h: 0.5, skin: 'trim' } },
    { p: 'tech_die', at: [4.75, 0.5, -4.25], o: { s: 11.5, windows: true, front: 5, top: 6 } },
    { p: 'door', at: [4.75, 0.5, -10], o: { w: 2, h: 2.75, leaves: 2, glass: 'full' } },
    { p: 'stairs', at: [4.75, 0, -10.5], o: { w: 3, n: 1, rise: 0.5, tread: 0.6 } },

    // The hall, felt on its roof inside a wooden rim.
    { p: 'block', at: [0, 0, 6.25], o: { w: 21, d: 8.5, h: 5.25, skin: 'wall_alt', top: 'grass' } },
    { p: 'roof_kerb', at: [0, 5.25, 6.25], o: { w: 21, d: 8.5, h: 0.75, wide: 0.6, skin: 'wood' } },
    { p: 'block', at: [-6.25, 0, -2.5], o: { w: 8.5, d: 9, h: 5.25, skin: 'wall_alt', top: 'grass' } },
    { p: 'roof_kerb', at: [-6.25, 5.25, -2.5], o: { w: 8.5, d: 9, h: 0.75, wide: 0.6, skin: 'wood' } },
    {
      p: 'tech_die',
      at: [-5.5, 5.25, 6],
      turn: 1,
      o: { s: 2.75, front: 3, top: 5, skin: 'accent', spot: 'trim' },
    },
    {
      p: 'tech_die',
      at: [-7.25, 5.25, -3],
      turn: 1,
      o: { s: 2.75, front: 2, top: 4, skin: 'accent', spot: 'trim' },
    },
    { p: 'roll_door', at: [-6.25, 0.05, -7], o: { w: 4.5, h: 3.75, ribs: 5 } },
    { p: 'window', at: [-9.4, 1.25, -7], o: { w: 1, h: 2 } },
    { p: 'window', at: [-10.5, 1.5, 1.75], turn: 2, o: { w: 2.5, h: 2, frame: 'deep' }, row: [5, 3.4] },
    { p: 'window', at: [10.5, 1.5, 6.25], turn: 6, o: { w: 2.5, h: 2, frame: 'deep' }, row: [2, 3.75] },
    { p: 'dock', at: [4.5, 0, 10.5], turn: 4, o: { w: 9, out: 1.25, h: 1 } },
    { p: 'roll_door', at: [4.5, 1, 10.5], turn: 4, o: { w: 2.75, h: 3, ribs: 4 }, row: [2, 4] },
    { p: 'window', at: [-5, 1.5, 10.5], turn: 4, o: { w: 2.5, h: 2, frame: 'deep' }, row: [2, 3.75] },
  ],
};
export default recipe;
