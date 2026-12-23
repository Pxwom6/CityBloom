import type { Recipe } from '../kit/recipe';

/**
 * The bell foundry: a bell as tall as a house hangs in a red frame over the gate, and small ones wait in the
 * yard to be rung.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I102-2',
  name: 'Bell foundry',
  w: 16,
  d: 24,
  paint: {
    wall: 'honey',
    wall_alt: 'redbrick',
    roof: 'plum',
    accent: 'tomato',
    sign: 'marigold',
    awning: 'navy',
    door: 'plum',
    metal: 'gunmetal',
    shop_glass: 'marigold',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'asphalt' } },

    { p: 'block', at: [0, 0, 2.5], o: { w: 14.5, d: 13, h: 5 } },
    { p: 'band', at: [0, 0, 2.5], o: { w: 14.5, d: 13, style: 'plinth', h: 1, out: 0.15, skin: 'wall_alt' } },
    {
      p: 'fac_shed_roof',
      at: [0, 5, 2.5],
      turn: 2,
      o: { w: 13, d: 14.5, rise: 3.25, eave: 0.3, verge: 0.2, seams: 5 },
    },
    { p: 'roll_door', at: [0, 0.05, -4], o: { w: 3.75, h: 3.75, ribs: 5 } },
    { p: 'window', at: [4.75, 1.5, -4], o: { w: 2, h: 2.5, top: 'arch', bars: 'cross' } },
    { p: 'window', at: [-4.75, 1.5, -4], o: { w: 2, h: 2.5, top: 'arch', bars: 'cross' } },
    {
      p: 'window',
      at: [7.25, 1.5, 2.5],
      turn: 6,
      o: { w: 2, h: 2.5, top: 'arch', bars: 'cross' },
      row: [3, 4],
    },
    {
      p: 'window',
      at: [-7.25, 1.5, 4.5],
      turn: 2,
      o: { w: 2, h: 2.5, top: 'arch', bars: 'cross' },
      row: [2, 4],
    },
    { p: 'fac_fire_mouth', at: [3.5, 0, 9], turn: 4, o: { w: 2.5, h: 3, out: 1, skin: 'wall_alt' } },
    { p: 'roll_door', at: [-2.5, 0.05, 9], turn: 4, o: { w: 3, h: 3.25, ribs: 4, role: 'metal' } },

    // The great bell in its frame.
    {
      p: 'fac_gantry',
      at: [0, 0, -7.75],
      o: { w: 9, h: 10, d: 3.25, beyond: 0.5, trolley: 4.5, rope: 0, skin: 'accent' },
    },
    { p: 'fac_giant_bell', at: [0, 3.75, -7.75], o: { r: 2.4, h: 5, skin: 'sign', band: 'accent' } },

    // Small ones.
    { p: 'fac_giant_bell', at: [6.25, 0.1, -9.5], o: { r: 1, h: 2, skin: 'sign', band: 'trim' } },
    { p: 'fac_giant_bell', at: [-6.5, 0.1, -9.75], o: { r: 0.8, h: 1.6, skin: 'metal', band: 'sign' } },
    { p: 'fac_flue', at: [6, 0, 10.4], o: { r: 0.75, h: 14, skin: 'trim' } },
    { p: 'heap', at: [-4.5, 0, 10.6], o: { w: 4, d: 2.25, h: 1.5, skin: 'metal' } },
  ],
};
export default recipe;
