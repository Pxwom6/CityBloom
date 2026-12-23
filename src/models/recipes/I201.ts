import type { Recipe } from '../kit/recipe';

/**
 * The paper mill: a giant roll lies on its tallest wall, and the paper running off it is the roof, ruled like a
 * page of an exercise book. It stands in most cities, so all but its roof is a plain, handsome hall.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I201',
  name: 'Paper mill',
  w: 24,
  d: 24,
  paint: {
    wall: 'lagoon',
    wall_alt: 'redbrick',
    roof: 'slate',
    accent: 'tomato',
    awning: 'blue',
    sign: 'yellow',
    door: 'navy',
    metal: 'periwinkle',
    wood: 'crust',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'asphalt' } },

    // The hall, and the paper over it.
    { p: 'block', at: [2, 0, -0.5], o: { w: 17.5, d: 17, h: 6 } },
    { p: 'band', at: [2, 0, -0.5], o: { w: 17.5, d: 17, style: 'plinth', h: 1, out: 0.2, skin: 'wall_alt' } },
    { p: 'tech_paper_roof', at: [2, 6, -0.5], o: { w: 17.5, d: 17, rise: 5, r: 2.75, hang: 1, lines: 8 } },

    // The front.
    { p: 'roll_door', at: [2, 0.05, -9], o: { w: 4.5, h: 3.75, ribs: 5 } },
    {
      p: 'window',
      at: [7.75, 1.4, -9],
      o: { w: 2, h: 2.75, top: 'arch', bars: 'grid' },
      row: [2, 3],
    },
    { p: 'window', at: [-2.25, 1.4, -9], o: { w: 2, h: 2.75, top: 'arch', bars: 'grid' } },
    { p: 'door', at: [-5, 0.05, -9], o: { w: 1.5, h: 2.75, top: 'arch' } },

    // Its sides, higher where the roll lies.
    { p: 'window', at: [10.75, 1.4, -0.5], turn: 6, o: { w: 2.25, h: 2.75, bars: 'grid' }, row: [4, 4] },
    { p: 'window', at: [10.75, 6.5, 5], turn: 6, o: { w: 2.25, h: 2.25, bars: 'cross' }, row: [2, 3] },
    { p: 'window', at: [-6.75, 1.4, -2.5], turn: 2, o: { w: 2.25, h: 2.75, bars: 'grid' }, row: [3, 4] },
    { p: 'window', at: [-6.75, 6.5, 5], turn: 2, o: { w: 2.25, h: 2.25, bars: 'cross' }, row: [2, 3] },

    // Behind: rolls go out by the dock.
    { p: 'dock', at: [4.5, 0, 8], turn: 4, o: { w: 9, out: 1.5, h: 1 } },
    { p: 'roll_door', at: [4.5, 1, 8], turn: 4, o: { w: 3, h: 3, ribs: 4 }, row: [2, 4.25] },
    { p: 'window', at: [-3.25, 1.4, 8], turn: 4, o: { w: 2.25, h: 2.75, bars: 'grid' } },
    { p: 'window', at: [2, 6.75, 8], turn: 4, o: { w: 2.5, h: 2.25, bars: 'cross' }, row: [4, 4] },

    {
      p: 'smoke_stack',
      at: [-9.25, 0, 5.5],
      o: { r: 1.25, h: 21, base: 3, bands: 2, skin: 'wall_alt', band: 'trim' },
    },

    // Logs come in, paper goes out.
    { p: 'fac_log_pile', at: [-9.25, 0, -4], turn: 0, o: { n: 4, tiers: 3, r: 0.55, l: 5, ends: 'trim' } },
    {
      p: 'fac_tin_stack',
      at: [9, 0, 10.25],
      o: { n: 2, tiers: 1, r: 0.9, h: 2, skin: 'trim', band: 'trim' },
    },
  ],
};
export default recipe;
