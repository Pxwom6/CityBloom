import type { Recipe } from '../kit/recipe';

/**
 * The strawberry farm: three long white tunnels where they ripen, and a strawberry to sell them from.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I013-4',
  name: 'Strawberry farm',
  w: 24,
  d: 24,
  paint: {
    wall: 'white',
    wall_alt: 'white',
    roof: 'pine',
    accent: 'tomato',
    awning: 'red',
    sign: 'yellow',
    door: 'teal',
    metal: 'steel',
    wood: 'larch',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24 } },
    // The tunnels.
    {
      p: 'fac_shed_roof',
      at: [0, 0, 3],
      o: {
        shape: 'arch',
        w: 6.5,
        d: 16,
        rise: 4.25,
        eave: 0,
        verge: 0,
        seams: 3,
        on: 'lights',
        n: 2,
        skin: 'trim',
        edge: 'accent',
      },
      row: [3, 7.75],
    },
    { p: 'barn_door', at: [0, 0.05, -5], o: { w: 2.5, h: 2.75 }, row: [3, 7.75] },
    { p: 'barn_door', at: [0, 0.05, 11], turn: 4, o: { w: 2.5, h: 2.75 }, row: [3, 7.75] },
    // The stall.
    { p: 'work_giant_strawberry', at: [-7.25, 0, -7.25], o: { r: 3.25, h: 6.25 } },
    { p: 'block', at: [-7.25, 0, -9.9], o: { w: 2.75, d: 1.75, h: 2.75 } },
    { p: 'door', at: [-7.25, 0.05, -10.77], o: { w: 1.75, h: 2.5, glass: 'full' } },
    { p: 'awning', at: [-7.25, 2.9, -10.77], o: { w: 3, out: 1, stripes: 3, points: false } },
    {
      p: 'work_crops',
      at: [4.5, 0, -8.6],
      turn: 2,
      o: { of: 'berries', n: 3, l: 13.5, apart: 1.9, h: 0.9, a: 'accent', b: 'accent', c: 'accent' },
    },
  ],
};
export default recipe;
