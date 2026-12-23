import type { Recipe } from '../kit/recipe';

/**
 * The thread mill: three tall storeys of windows, a column of hoist doors up the middle, and a reel of thread
 * as big as a room on top of the stair tower.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I101-3',
  name: 'Thread mill',
  w: 16,
  d: 24,
  paint: {
    wall: 'rose',
    wall_alt: 'oat',
    roof: 'terracotta',
    accent: 'marigold',
    sign: 'sunflower',
    awning: 'red',
    door: 'navy',
    metal: 'steel',
    wood: 'larch',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'asphalt' } },

    // The mill.
    { p: 'block', at: [2.25, 0, -1.5], o: { w: 10.5, d: 16, h: 9.75 } },
    {
      p: 'band',
      at: [2.25, 0, -1.5],
      o: { w: 10.5, d: 16, style: 'plinth', h: 0.9, out: 0.15, skin: 'wall_alt' },
    },
    {
      p: 'fac_shed_roof',
      at: [2.25, 9.75, -1.5],
      o: { w: 10.5, d: 16, rise: 2.75, eave: 0.25, verge: 0.4, seams: 5 },
    },
    {
      p: 'window',
      at: [5.65, 1.25, -9.5],
      o: { w: 1.75, h: 2.1, frame: 'thin', bars: 'middle' },
      up: [3, 3],
    },
    {
      p: 'window',
      at: [-1.15, 1.25, -9.5],
      o: { w: 1.75, h: 2.1, frame: 'thin', bars: 'middle' },
      up: [3, 3],
    },
    { p: 'barn_door', at: [2.25, 0.35, -9.5], o: { w: 2, h: 2.4, brace: 'none' }, up: [3, 3] },
    { p: 'round_window', at: [2.25, 10.6, -9.5], o: { r: 0.75, bars: 'cross' } },
    {
      p: 'window',
      at: [7.5, 1.25, -1.5],
      turn: 6,
      o: { w: 1.75, h: 2.1, frame: 'thin' },
      row: [5, 3],
      up: [3, 3],
    },
    {
      p: 'window',
      at: [-3, 4.25, 0],
      turn: 2,
      o: { w: 1.75, h: 2.1, frame: 'thin' },
      row: [4, 3],
      up: [2, 3],
    },
    {
      p: 'window',
      at: [2.25, 4.25, 6.5],
      turn: 4,
      o: { w: 1.75, h: 2.1, frame: 'thin' },
      row: [3, 3.2],
      up: [2, 3],
    },
    { p: 'roll_door', at: [4, 0.05, 6.5], turn: 4, o: { w: 3.25, h: 3, ribs: 4 } },
    { p: 'door', at: [0, 0.05, 6.5], turn: 4, o: { w: 1.5, h: 2.5, glass: 'none' } },

    // The stair tower and its reel.
    { p: 'block', at: [-5.1, 0, -7], o: { w: 4.25, d: 4.25, h: 11.5 } },
    { p: 'band', at: [-5.1, 11.1, -7], o: { w: 4.25, d: 4.25, style: 'line', h: 0.4, out: 0.2 } },
    { p: 'door', at: [-5.1, 0.05, -9.125], o: { w: 1.75, h: 2.75, top: 'arch', leaves: 2 } },
    { p: 'window', at: [-5.1, 4.25, -9.125], o: { w: 1.25, h: 2.1, frame: 'thin' }, up: [2, 3] },
    { p: 'window', at: [-7.225, 4.25, -7], turn: 2, o: { w: 1.25, h: 2.1, frame: 'thin' }, up: [2, 3] },
    { p: 'fac_cotton_reel', at: [-5.1, 11.6, -7], o: { r: 2, h: 3.5 } },

    // The boiler house and the chimney.
    { p: 'block', at: [-5, 0, 0.5], o: { w: 4, d: 5, h: 3.25, skin: 'wall_alt' } },
    {
      p: 'lean_roof',
      at: [-5, 3.25, 0.5],
      turn: 2,
      o: { w: 5, d: 4, rise: 1, eave: 0.25, courses: 1, gables: 'wall_alt' },
    },
    { p: 'fac_flue', at: [-5.25, 0, 5], o: { r: 0.9, h: 17, bands: 2, band: 'awning' } },

    // The yard: reels waiting for the lorry.
    { p: 'fac_cotton_reel', at: [-6.3, 0, -3.6], o: { r: 0.75, h: 1.25, thread: 'sign' } },
    { p: 'fac_cotton_reel', at: [6, 0, 9], o: { r: 0.9, h: 1.5, thread: 'awning' } },
    { p: 'crates', at: [-0.5, 0, 9.5], o: { n: 4, size: 1 } },
  ],
};
export default recipe;
