import type { Recipe } from '../kit/recipe';

/**
 * The headphone works: a white hall with two round eyes and a wide smile of glass, wearing the biggest
 * headphones in the city.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I122-2',
  name: 'Headphone works',
  w: 16,
  d: 24,
  paint: {
    wall: 'lagoon',
    wall_alt: 'white',
    roof: 'white',
    accent: 'plum',
    sign: 'yellow',
    awning: 'coral',
    door: 'plum',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'paving' } },

    { p: 'block', at: [0, 0, 0], o: { w: 11, d: 18, h: 6 } },
    {
      p: 'fac_shed_roof',
      at: [0, 6, 0],
      o: { shape: 'arch', w: 11, d: 18, rise: 2.5, verge: 0.3, seams: 5 },
    },
    {
      p: 'fac_headphones',
      at: [0, 0, -4],
      o: { w: 11, h: 10, cup: 4, r: 3, thick: 1.75, skin: 'awning', pad: 'accent' },
    },

    // The face.
    { p: 'round_window', at: [2.5, 5, -9], o: { r: 1.25, bars: 'none' } },
    { p: 'round_window', at: [-2.5, 5, -9], o: { r: 1.25, bars: 'none' } },
    { p: 'door', at: [0, 0.05, -9], o: { w: 2.25, h: 2.5, leaves: 2, glass: 'full' } },
    { p: 'ribbon', at: [3.4, 0.75, -9], o: { w: 3.25, h: 1.75, runs: 2, frame: 'deep' } },
    { p: 'ribbon', at: [-3.4, 0.75, -9], o: { w: 3.25, h: 1.75, runs: 2, frame: 'deep' } },

    { p: 'window', at: [5.5, 1.75, 4.5], turn: 6, o: { w: 2.25, h: 2.75, frame: 'thin' }, row: [3, 2.9] },
    { p: 'window', at: [-5.5, 1.75, 4.5], turn: 2, o: { w: 2.25, h: 2.75, frame: 'thin' }, row: [3, 2.9] },
    { p: 'roll_door', at: [2, 0.05, 9], turn: 4, o: { w: 3.5, h: 3.5, ribs: 4 } },
    { p: 'window', at: [-3, 1.75, 9], turn: 4, o: { w: 2.25, h: 2, frame: 'thin' } },
    { p: 'air_unit', at: [-6.75, 0, 5], turn: 2, o: { w: 2, d: 1.5, h: 1.5 }, row: [2, 3] },
    { p: 'crates', at: [-4, 0, 10.6], o: { n: 3, size: 1, skin: 'awning' } },
    { p: 'hedge', at: [5.5, 0, -10.75], o: { w: 4, d: 1, h: 0.75 } },
    { p: 'hedge', at: [-5.5, 0, -10.75], o: { w: 4, d: 1, h: 0.75 } },
  ],
};
export default recipe;
