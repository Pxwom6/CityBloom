import type { Recipe } from '../kit/recipe';

/**
 * The dairy: whose milk it is can be seen from the hills, for the barn's roof wears the cow's own coat; a churn as tall
 * as the barn stands beside it.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I011',
  name: 'Dairy',
  w: 16,
  d: 16,
  paint: {
    wall: 'honey',
    wall_alt: 'white',
    roof: 'red',
    accent: 'navy',
    awning: 'blue',
    sign: 'yellow',
    door: 'tomato',
    metal: 'coal',
    wood: 'larch',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16 } },
    { p: 'ground', at: [2.25, 0, -5.75], o: { w: 4, d: 4.5, of: 'paving', layer: 1 } },
    // The barn.
    { p: 'block', at: [2.25, 0, 1.5], o: { w: 10, d: 10.5, h: 3.5 } },
    { p: 'band', at: [2.25, 0, 1.5], o: { w: 10, d: 10.5, style: 'plinth', h: 0.75, skin: 'trim' } },
    { p: 'work_cow_roof', at: [2.25, 3.5, 1.5], o: { w: 10, d: 10.5, rise: 4.75, eave: 0.45, verge: 0.5 } },
    { p: 'barn_door', at: [2.25, 0.05, -3.75], o: { w: 3.5, h: 3.5 } },
    { p: 'round_window', at: [2.25, 5.25, -3.75], o: { r: 0.9 } },
    { p: 'window', at: [5.75, 1.25, -3.75], o: { w: 1.5, h: 1.5, bars: 'cross' } },
    { p: 'window', at: [-1.25, 1.25, -3.75], o: { w: 1.5, h: 1.5, bars: 'cross' } },
    { p: 'window', at: [7.25, 1.25, 1.5], turn: 6, o: { w: 1.75, h: 1.5 }, row: [3, 3.2] },
    { p: 'barn_door', at: [2.25, 0.05, 6.75], turn: 4, o: { w: 3, h: 3 } },
    { p: 'window', at: [2.25, 4.75, 6.75], turn: 4, o: { w: 1.5, h: 1.5 } },
    { p: 'window', at: [2.25, 1.25, 6.75], turn: 4, o: { w: 1.5, h: 1.5 }, row: [2, 7] },
    // The churn, and who fills it.
    { p: 'work_churn', at: [-5.1, 0, 0.75], o: { r: 1.75, h: 6, skin: 'trim' } },
    { p: 'work_beast', at: [-5, 0, -4.6], turn: 7, o: { of: 'cow', s: 2.5 } },
    { p: 'work_rail_fence', at: [-4.25, 0, -7.4], o: { w: 7, n: 4 } },
    { p: 'hedge', at: [-5, 0, 6.5], o: { w: 4.5, d: 1.25, h: 1 } },
  ],
};
export default recipe;
