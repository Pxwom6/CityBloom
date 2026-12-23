import type { Recipe } from '../kit/recipe';

/** The domino: the five-three stood on its end, every pip a round window two storeys high. */
const recipe: Recipe = {
  v: 1,
  id: 'C212-2',
  name: 'Domino tower',
  w: 16,
  d: 24,
  paint: {
    wall: 'white',
    wall_alt: 'white',
    glass: 'navy',
    shop_glass: 'navy',
    accent: 'coal',
    door: 'navy',
    awning: 'red',
    sign: 'yellow',
    metal: 'sunflower',
    trim: 'white',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'paving' } },
    {
      p: 'off_floors',
      at: [0, 0, 2.5],
      o: {
        w: 14.5,
        d: 16,
        h: 6,
        rows: 1,
        pane: 3.5,
        foot: 0.6,
        head: 1.2,
        band: 0.1,
        on: 'not_front',
        glass: 'shop_glass',
        skin: 'accent',
        lip: 0.6,
        lipOut: 0.4,
      },
    },
    { p: 'shopfront', at: [0, 0.1, -5.5], o: { w: 13, h: 4.25, panes: 5, door: 'middle' } },
    { p: 'awning', at: [0, 5.1, -5.5], o: { w: 13.5, out: 1.75, stripes: 11 } },
    { p: 'again_domino', at: [0, 5.9, 2.5], o: { w: 13.5, d: 10, h: 51, over: 5, under: 3, rows: 12 } },
    { p: 'tree_spot', at: [5.5, 0, -10] },
    { p: 'tree_spot', at: [-5.5, 0, -10] },
    { p: 'planter', at: [0, 0, -10.5], o: { w: 5, d: 1, of: 'awning', skin: 'trim' } },
  ],
};
export default recipe;
