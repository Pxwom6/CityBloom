import type { Recipe } from '../kit/recipe';

/** The solar daisies: a field of giant flowers with panels for petals, all turned to the sun, and sheep to mow it. */
const recipe: Recipe = {
  v: 1,
  id: 'solar',
  name: 'Solar daisies',
  w: 48,
  d: 40,
  paint: {
    wall: 'ivory',
    roof: 'verdigris',
    trim: 'snow',
    sign: 'sunflower',
    accent: 'leaf',
    door: 'teal',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 48, d: 40, of: 'grass' } },
    { p: 'ground', at: [0, 0, -5], o: { w: 48, d: 3, of: 'paving', layer: 1 } },
    { p: 'ground', at: [18, 0, -13.25], o: { w: 3, d: 13.5, of: 'paving', layer: 1 } },
    { p: 'util_solar_flower', at: [0, 0, 13.25], o: { h: 7.5, r: 6, petals: 7 }, row: [4, 11.75] },
    {
      p: 'util_solar_flower',
      at: [-1.5, 0, 1.75],
      o: { h: 6, r: 5.5, petals: 7, leaves: false },
      row: [3, 12.75],
    },
    { p: 'util_solar_flower', at: [-5.5, 0, -12.25], o: { h: 4.75, r: 5, petals: 7 }, row: [3, 11.75] },
    { p: 'util_lodge', at: [15.25, 0, -11.5], o: { w: 6, d: 5, h: 3.5, rise: 2.5, windows: 2 } },
    { p: 'civ_flag', at: [21.5, 0.1, -17.5], o: { h: 7, w: 2 } },
    { p: 'work_beast', at: [6.5, 0.1, -16], turn: 3, o: { of: 'sheep', s: 2 } },
    { p: 'work_rail_fence', at: [-6, 0, -19.5], o: { w: 24, h: 1.25, n: 2 } },
  ],
};
export default recipe;
