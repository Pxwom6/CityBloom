import type { Recipe } from '../kit/recipe';

/** The patrol wing: two blue doors under the station's navy hat, a small blue lamp at the corner. */
const recipe: Recipe = {
  v: 1,
  id: 'annex-patrolWing',
  name: 'Patrol wing',
  w: 9,
  d: 8,
  paint: {
    wall: 'ivory',
    accent: 'navy',
    awning: 'blue',
    sign: 'sunflower',
    door: 'blue',
    shop_glass: 'blue',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 9, d: 8, of: 'asphalt' } },
    { p: 'block', at: [0, 0, 0.75], o: { w: 8, d: 5.75, h: 3.75 } },
    {
      p: 'hat_roof',
      at: [0, 3.75, 0.75],
      o: { w: 8, d: 5.75, rise: 1.75, eave: 0.4, courses: 0, skin: 'accent', edge: 'trim' },
    },
    { p: 'roll_door', at: [0, 0.05, -2.1], o: { w: 3, h: 2.75, ribs: 3 }, row: [2, 3.75] },
    { p: 'civ_badge', at: [0, 3.3, -2.1], o: { shape: 'star', s: 1.25, out: 0.2, skin: 'sign' } },
    { p: 'window', at: [4, 1.25, 0.75], turn: 6, o: { w: 1.5, h: 1.5, frame: 'flat' }, row: [2, 2.5] },
    { p: 'window', at: [-4, 1.25, 0.75], turn: 2, o: { w: 1.5, h: 1.5, frame: 'flat' }, row: [2, 2.5] },
    { p: 'window', at: [0, 1.25, 3.6], turn: 4, o: { w: 1.5, h: 1.5, frame: 'flat' }, row: [3, 2.5] },
  ],
};
export default recipe;
