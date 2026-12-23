import type { Recipe } from '../kit/recipe';

/**
 * The honey farm: a straw hive big enough to walk into, a bee at rest on it, and the small hives they come from among
 * the flowers.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I013',
  name: 'Honey farm',
  w: 24,
  d: 24,
  paint: {
    wall: 'white',
    wall_alt: 'lagoon',
    roof: 'pine',
    accent: 'yellow',
    awning: 'red',
    sign: 'plum',
    door: 'walnut',
    metal: 'coal',
    wood: 'waffle',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24 } },
    { p: 'ground', at: [-4.5, 0, -7.5], o: { w: 3, d: 8.75, of: 'paving', layer: 1 } },
    // The hive.
    { p: 'work_skep', at: [-4.5, 0, 3.5], o: { r: 6.25, h: 9.5, coils: 7, second: 'accent' } },
    { p: 'work_bee', at: [-4.5, 9.4, 3.5], turn: 1, o: { l: 6, skin: 'accent' } },
    { p: 'block', at: [-4.5, 0, -2.25], o: { w: 3.25, d: 2, h: 3 } },
    { p: 'fac_shed_roof', at: [-4.5, 3, -2.25], o: { w: 3.25, d: 2, rise: 1.25, seams: 0 } },
    { p: 'door', at: [-4.5, 0.05, -3.25], o: { w: 1.75, h: 2.6, top: 'round' } },
    // Where the honey is put up.
    { p: 'block', at: [6.5, 0, 5.25], o: { w: 9, d: 9, h: 4 } },
    { p: 'house_roof', at: [6.5, 4, 5.25], o: { w: 9, d: 9, rise: 3.25, eave: 0.4, verge: 0.4, courses: 2 } },
    { p: 'barn_door', at: [6.5, 0.05, 0.75], o: { w: 3, h: 3 } },
    { p: 'round_window', at: [6.5, 5, 0.75], o: { r: 0.75 } },
    { p: 'window', at: [11, 1.25, 5.25], turn: 6, o: { w: 1.75, h: 1.75 }, row: [2, 3.75] },
    { p: 'barn_door', at: [6.5, 0.05, 9.75], turn: 4, o: { w: 3, h: 3 } },
    { p: 'window', at: [6.5, 1.25, 9.75], turn: 4, o: { w: 1.25, h: 1.5 }, row: [2, 6] },
    // The small hives, and what the bees like.
    {
      p: 'work_hives',
      at: [4.25, 0, -4],
      o: { n: 5, apart: 2.6, s: 1.5, a: 'awning', b: 'wall_alt', c: 'accent' },
    },
    {
      p: 'work_crops',
      at: [4.4, 0, -8.6],
      turn: 2,
      o: { of: 'flowers', n: 4, l: 13.5, apart: 1.6, h: 0.9, a: 'accent', b: 'sign', c: 'awning' },
    },
    {
      p: 'work_crops',
      at: [-9, 0, -8.6],
      turn: 2,
      o: { of: 'flowers', n: 3, l: 5, apart: 1.6, h: 0.9, a: 'sign', b: 'awning', c: 'accent' },
    },
  ],
};
export default recipe;
