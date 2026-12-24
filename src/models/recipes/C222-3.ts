import type { Recipe } from '../kit/recipe';

/** The sail: one tall white sail full of wind, its mast up the straight side and a pennant at the top. */
const recipe: Recipe = {
  v: 1,
  id: 'C222-3',
  name: 'Sail tower',
  w: 16,
  d: 24,
  paint: {
    wall: 'white',
    wall_alt: 'sky',
    glass: 'lagoon',
    shop_glass: 'pool',
    accent: 'navy',
    door: 'navy',
    awning: 'blue',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'paving' } },

    {
      p: 'off_floors',
      at: [0, 0, 2.5],
      o: {
        w: 14.5,
        d: 15.5,
        h: 5.5,
        corner: 'round',
        r: 3,
        rows: 1,
        pane: 3.5,
        foot: 0.6,
        head: 1.1,
        band: 0.1,
        on: 'not_front',
        glass: 'shop_glass',
        skin: 'accent',
        lip: 0.6,
        lipOut: 0.4,
      },
    },
    { p: 'shopfront', at: [0, 0.1, -5.25], o: { w: 7.75, h: 4, panes: 3, door: 'middle' } },
    {
      p: 'off_sail',
      at: [0, 5.5, 2.5],
      o: { w: 13, d: 10, h: 47, tip: 1.5, full: 0.8, n: 6, rows: 11, mast: 5.5 },
    },
    { p: 'tree_spot', at: [5.5, 0, -10] },
    { p: 'tree_spot', at: [-5.5, 0, -10] },
    { p: 'planter', at: [0, 0, -10.5], o: { w: 3.5, d: 1, of: 'accent', skin: 'trim' } },
  ],
};
export default recipe;
