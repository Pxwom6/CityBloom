import type { Recipe } from '../kit/recipe';

/** The egg: a great pale egg full of windows, sitting in a tall striped cup. */
const recipe: Recipe = {
  v: 1,
  id: 'C222',
  name: 'Egg in its cup',
  w: 24,
  d: 24,
  paint: {
    wall: 'ivory',
    wall_alt: 'white',
    glass: 'steel',
    shop_glass: 'shopglass',
    accent: 'verdigris',
    door: 'teal',
    awning: 'green',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'paving' } },

    {
      p: 'off_floors',
      at: [0, 0, 1.5],
      o: {
        w: 19,
        d: 19,
        h: 6,
        corner: 'tube',
        sides: 12,
        rows: 1,
        cols: 1,
        colsSide: 1,
        side: 0.4,
        foot: 0.6,
        head: 1.1,
        band: 0.1,
        glass: 'shop_glass',
        skin: 'metal',
        lip: 0.6,
        lipOut: 0.5,
        top: 'grass',
      },
    },
    { p: 'off_portal', at: [0, 0, -8.15], o: { w: 5, h: 5.5, out: 1.25, top: 'round' } },
    { p: 'off_egg_cup', at: [0, 6, 1.5], o: { r: 9.75, h: 20, foot: 7.5, waist: 4.5 } },
    { p: 'off_egg', at: [0, 24.5, 1.5], o: { r: 10, h: 27, sunk: 0.2, rings: 8, band: 'none', space: 1.4 } },
    { p: 'tree_spot', at: [9, 0, -10] },
    { p: 'tree_spot', at: [-9, 0, -10] },
    { p: 'planter', at: [0, 0, -10.5], o: { w: 5, d: 1, of: 'awning', skin: 'trim' } },
  ],
};
export default recipe;
