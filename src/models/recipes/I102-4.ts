import type { Recipe } from '../kit/recipe';

/**
 * The anchor works: a yellow crane across the yard lifts an anchor as big as a boat, in front of a long red
 * shed.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I102-4',
  name: 'Anchor works',
  w: 24,
  d: 24,
  paint: {
    wall: 'teal',
    wall_alt: 'white',
    roof: 'white',
    accent: 'navy',
    sign: 'marigold',
    awning: 'red',
    door: 'tomato',
    metal: 'gunmetal',
    wood: 'oak',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'asphalt' } },

    // The shed.
    { p: 'block', at: [0, 0, 5], o: { w: 22, d: 11, h: 6 } },
    { p: 'band', at: [0, 0, 5], o: { w: 22, d: 11, style: 'plinth', h: 1, out: 0.2, skin: 'wall_alt' } },
    {
      p: 'fac_shed_roof',
      at: [0, 6, 5],
      turn: 2,
      o: { w: 11, d: 22, rise: 2.75, eave: 0.4, verge: 0.4, seams: 7 },
    },
    { p: 'barn_door', at: [6.5, 0.05, -0.5], o: { w: 4.5, h: 4.5 } },
    { p: 'barn_door', at: [-6.5, 0.05, -0.5], o: { w: 4.5, h: 4.5 } },
    { p: 'window', at: [0, 1.75, -0.5], o: { w: 2.25, h: 2.75, bars: 'grid' }, row: [2, 3] },
    { p: 'window', at: [11, 2, 5], turn: 6, o: { w: 2.25, h: 2.75, bars: 'grid' }, row: [2, 4.5] },
    { p: 'window', at: [-11, 2, 5], turn: 2, o: { w: 2.25, h: 2.75, bars: 'grid' }, row: [2, 4.5] },
    { p: 'roll_door', at: [4, 0.05, 10.5], turn: 4, o: { w: 4, h: 4, ribs: 5, role: 'metal' } },
    { p: 'window', at: [-3.5, 1.75, 10.5], turn: 4, o: { w: 2, h: 2.75, bars: 'grid' }, row: [3, 3] },
    { p: 'crates', at: [8.5, 0, 11.2], o: { n: 2, size: 1.2 } },
    { p: 'fac_flue', at: [-9, 0, 11.1], o: { r: 0.8, h: 16, skin: 'trim', band: 'awning' } },

    // The crane and what it carries.
    {
      p: 'fac_gantry',
      at: [0, 0, -6],
      o: { w: 17, h: 11, d: 4, beyond: 2, trolley: 8.5, rope: 1.5, skin: 'sign' },
    },
    { p: 'fac_giant_anchor', at: [0, 1.25, -6], o: { s: 8, skin: 'accent', stock: 'wood' } },

    // More of them, and chain.
    { p: 'fac_giant_anchor', at: [6, 0, -9.5], o: { s: 3, skin: 'awning', stock: 'wood' } },
    { p: 'fac_giant_anchor', at: [9.5, 0, -9.5], o: { s: 3, skin: 'accent', stock: 'wood' } },
    { p: 'crates', at: [-10, 0, -4], o: { n: 5, size: 1.1 } },
  ],
};
export default recipe;
