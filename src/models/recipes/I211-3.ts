import type { Recipe } from '../kit/recipe';

/**
 * The woollen mill: four floors of tall windows under a hipped roof, a stair tower at its corner with a flag, and a
 * low dye house beside it, its water in a tank on the roof. An ordinary big works: its walls and roof take the game's colours.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I211-3',
  name: 'Woollen mill',
  w: 24,
  d: 24,
  paint: {
    wall: 'apricot',
    wall_alt: 'oat',
    roof: 'slate',
    accent: 'poppy',
    awning: 'teal',
    sign: 'yellow',
    door: 'teal',
    metal: 'steel',
    wood: 'oak',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'asphalt' } },

    // The mill.
    { p: 'block', at: [3.5, 0, 1], o: { w: 15.5, d: 15, h: 13.5 } },
    {
      p: 'band',
      at: [3.5, 0, 1],
      o: { w: 15.5, d: 15, style: 'plinth', h: 0.9, out: 0.15, skin: 'wall_alt' },
    },
    { p: 'band', at: [3.5, 12.9, 1], o: { w: 15.5, d: 15, h: 0.6, out: 0.3 } },
    { p: 'hip_roof', at: [3.5, 13.5, 1], o: { w: 15.5, d: 15, style: 'mansard', lean: 2.5, rise: 3, eave: 0.4, courses: 2 } }, // prettier-ignore
    {
      p: 'window',
      at: [4.75, 1.25, -6.5],
      o: { w: 2.25, h: 2.25, bars: 'cross' },
      row: [4, 3.1],
      up: [4, 3.1],
    },
    { p: 'window', at: [11.25, 1.25, 1], turn: 6, o: { w: 2.25, h: 2.25, bars: 'cross' }, row: [4, 3.4], up: [4, 3.1] }, // prettier-ignore
    { p: 'window', at: [3.5, 4.35, 8.5], turn: 4, o: { w: 2.25, h: 2.25, bars: 'middle' }, row: [4, 3.4], up: [3, 3.1] }, // prettier-ignore
    { p: 'window', at: [-4.25, 7.45, 3.5], turn: 2, o: { w: 2.25, h: 2.25, bars: 'middle' }, row: [2, 3.4], up: [2, 3.1] }, // prettier-ignore
    { p: 'roll_door', at: [3.5, 0.05, 8.5], turn: 4, o: { w: 3.5, h: 3.25, ribs: 4 }, row: [2, 5] },

    // The stair tower.
    { p: 'block', at: [-3.75, 0, -6.25], o: { w: 5, d: 5, h: 17.5, skin: 'wall' } },
    { p: 'band', at: [-3.75, 16.75, -6.25], o: { w: 5, d: 5, h: 0.75, out: 0.35 } },
    {
      p: 'hip_roof',
      at: [-3.75, 17.5, -6.25],
      o: { w: 5, d: 5, style: 'bell', rise: 4, eave: 0.6, courses: 2 },
    },
    { p: 'pennant', at: [-3.75, 21.3, -6.25], o: { h: 2.5, w: 1.75, skin: 'accent' } },
    { p: 'door', at: [-3.75, 0.05, -8.75], o: { w: 2, h: 3, leaves: 2, glass: 'top' } },
    { p: 'canopy', at: [-3.75, 3.25, -8.75], o: { w: 3, out: 1.2, h: 0.3, skin: 'awning' } },
    { p: 'window', at: [-3.75, 4.75, -8.75], o: { w: 1.5, h: 2.5, bars: 'cross' }, up: [3, 4] },
    { p: 'window', at: [-6.25, 4.75, -6.25], turn: 2, o: { w: 1.5, h: 2.5, bars: 'cross' }, up: [3, 4] },

    // The dye house, the tank, and bales for the carts.
    { p: 'block', at: [-7.5, 0, 3.25], o: { w: 6.5, d: 10, h: 4.25, skin: 'wall_alt' } },
    { p: 'fac_shed_roof', at: [-7.5, 4.25, 3.25], o: { w: 6.5, d: 10, rise: 2, eave: 0.3, verge: 0.3, seams: 4, ends: 'wall_alt' } }, // prettier-ignore
    { p: 'roll_door', at: [-7.5, 0.05, -1.75], o: { w: 3.5, h: 3, ribs: 4, role: 'accent' } },
    { p: 'window', at: [-10.75, 1.25, 3.25], turn: 2, o: { w: 2, h: 1.75, bars: 'middle' }, row: [3, 3] },
    { p: 'window', at: [-7.5, 1.25, 8.25], turn: 4, o: { w: 2, h: 1.75, bars: 'middle' }, row: [2, 2.75] },
    { p: 'water_tank', at: [3.5, 16.5, 2], o: { r: 1.75, h: 2.75, legs: 3 } },
    { p: 'crates', at: [-9.25, 0, -5], o: { n: 4, size: 1.1 } },
    { p: 'hedge', at: [5, 0, -9], o: { w: 11, d: 0.9, h: 0.75 } },
    { p: 'tree_spot', at: [10, 0, -10] },
  ],
};
export default recipe;
