import type { Recipe } from '../kit/recipe';

/**
 * The egg farm: the hen house's roof is an open box of eggs, brown and white in turn, and the hens walk about in front.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I012-2',
  name: 'Egg farm',
  w: 16,
  d: 16,
  paint: {
    wall: 'apricot',
    wall_alt: 'lagoon',
    roof: 'terracotta',
    accent: 'tomato',
    awning: 'red',
    sign: 'yellow',
    door: 'red',
    metal: 'coal',
    wood: 'oak',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16 } },
    { p: 'block', at: [0, 0, 0.25], o: { w: 13.5, d: 8.5, h: 3.25 } },
    { p: 'work_egg_box', at: [0, 3.25, 0.25], o: { w: 14.5, d: 9.5, h: 1.5 } },
    { p: 'barn_door', at: [0, 0.05, -4], o: { w: 2.75, h: 2.75 } },
    { p: 'window', at: [4.5, 1, -4], o: { w: 1.75, h: 1.5 }, row: [2, 2.75] },
    { p: 'window', at: [-4.5, 1, -4], o: { w: 1.75, h: 1.5 }, row: [2, 2.75] },
    { p: 'window', at: [6.75, 1, 0.5], turn: 6, o: { w: 3, h: 1.5 } },
    { p: 'window', at: [-6.75, 1, 0.5], turn: 2, o: { w: 3, h: 1.5 } },
    { p: 'roll_door', at: [0, 0.05, 4.5], turn: 4, o: { w: 3, h: 2.75, ribs: 4 } },
    // The hens.
    { p: 'ground', at: [0, 0, -5.75], o: { w: 2.5, d: 4.25, of: 'paving', layer: 1 } },
    { p: 'work_rail_fence', at: [4.75, 0, -7.5], o: { w: 6, n: 3 } },
    { p: 'work_beast', at: [-4.25, 0, -5.9], turn: 1, o: { of: 'hen', s: 2, second: 'accent' } },
  ],
};
export default recipe;
