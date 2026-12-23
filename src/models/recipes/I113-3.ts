import type { Recipe } from '../kit/recipe';

/**
 * The clock works: a handsome three-storey block with a clock tower in the middle of its front, a clock on
 * every side of it, and a great cog on the wall.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I113-3',
  name: 'Clock works',
  w: 16,
  d: 24,
  paint: {
    wall: 'periwinkle',
    wall_alt: 'white',
    roof: 'slate',
    accent: 'marigold',
    sign: 'yellow',
    awning: 'navy',
    door: 'tomato',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'asphalt' } },

    // The works.
    { p: 'block', at: [0, 0, 0], o: { w: 14.5, d: 16, h: 9.5 } },
    {
      p: 'band',
      at: [0, 0, 0],
      o: { w: 14.5, d: 16, style: 'plinth', h: 1, out: 0.15, skin: 'wall_alt' },
    },
    {
      p: 'hip_roof',
      at: [0, 9.5, 0],
      o: { w: 14.5, d: 16, style: 'mansard', rise: 2.25, eave: 0.4, courses: 3 },
    },
    { p: 'window', at: [5, 1.5, -8], o: { w: 2.5, h: 2.1, bars: 'grid' }, up: [3, 2.75] },
    { p: 'window', at: [-5, 1.5, -8], o: { w: 2.5, h: 2.1, bars: 'grid' }, up: [3, 2.75] },
    {
      p: 'window',
      at: [7.25, 1.5, 0],
      turn: 6,
      o: { w: 2.25, h: 2.1, frame: 'thin' },
      row: [4, 3.75],
      up: [3, 2.75],
    },
    {
      p: 'window',
      at: [-7.25, 1.5, 0],
      turn: 2,
      o: { w: 2.25, h: 2.1, frame: 'thin' },
      row: [4, 3.75],
      up: [3, 2.75],
    },
    {
      p: 'window',
      at: [0, 4.25, 8],
      turn: 4,
      o: { w: 2.25, h: 2.1, frame: 'thin' },
      row: [3, 4.25],
      up: [2, 2.75],
    },
    { p: 'roll_door', at: [2.5, 0.05, 8], turn: 4, o: { w: 3.5, h: 3.25, ribs: 4 } },
    { p: 'door', at: [-2.5, 0.05, 8], turn: 4, o: { w: 1.5, h: 2.5, glass: 'none' } },

    // The tower.
    { p: 'block', at: [0, 0, -7.75], o: { w: 5, d: 5, h: 14 } },
    { p: 'band', at: [0, 9.5, -7.75], o: { w: 5, d: 5, style: 'line', h: 0.4, out: 0.2 } },
    { p: 'band', at: [0, 13.6, -7.75], o: { w: 5, d: 5, style: 'cornice', h: 0.5, out: 0.3 } },
    {
      p: 'hat_roof',
      at: [0, 14.1, -7.75],
      o: { style: 'bell', w: 5, d: 5, rise: 3.25, eave: 0.4, courses: 2 },
    },
    { p: 'clock', at: [0, 11.75, -10.25], o: { r: 1.6, rim: 'accent' } },
    { p: 'clock', at: [2.5, 11.75, -7.75], turn: 6, o: { r: 1.6, rim: 'accent' } },
    { p: 'clock', at: [-2.5, 11.75, -7.75], turn: 2, o: { r: 1.6, rim: 'accent' } },
    { p: 'fac_roof_clock', at: [0, 12.9, 2.5], o: { r: 4.25 } },
    { p: 'door', at: [0, 0.05, -10.25], o: { w: 2.5, h: 3.25, top: 'arch', leaves: 2 } },
    { p: 'emblem', at: [0, 6.75, -10.4], o: { shape: 'gear', size: 2.75, skin: 'accent' } },

    // The yard.
    { p: 'crates', at: [-5.75, 0, 9.75], o: { n: 5, size: 1 } },
    { p: 'emblem', at: [6, 1.25, 9.25], turn: 4, o: { shape: 'gear', size: 2.25, skin: 'metal' } },
    { p: 'hedge', at: [5, 0, -10.6], o: { w: 4, d: 0.75, h: 0.75 } },
    { p: 'hedge', at: [-5, 0, -10.6], o: { w: 4, d: 0.75, h: 0.75 } },
  ],
};
export default recipe;
