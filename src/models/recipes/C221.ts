import type { Recipe } from '../kit/recipe';

/** The glass corner: a calm stone block with one corner cut from glass, taller than the rest and lit all the way up. */
const recipe: Recipe = {
  v: 1,
  id: 'C221',
  name: 'Glass-cornered office',
  w: 16,
  d: 24,
  paint: {
    wall: 'ivory',
    wall_alt: 'white',
    glass: 'gunmetal',
    shop_glass: 'pool',
    accent: 'verdigris',
    door: 'teal',
    awning: 'green',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'paving' } },

    {
      p: 'off_floors',
      at: [0, 0, 2.5],
      o: {
        w: 14,
        d: 16,
        h: 6,
        rows: 1,
        pane: 3.5,
        foot: 0.6,
        head: 1.2,
        band: 0.1,
        on: 'not_front',
        glass: 'shop_glass',
        skin: 'metal',
        lip: 0.6,
        lipOut: 0.4,
        top: 'none',
      },
    },
    { p: 'shopfront', at: [-2.4, 0.1, -5.5], o: { w: 8.5, h: 4.25, panes: 3, door: 'left' } },
    { p: 'canopy', at: [-2.4, 4.7, -5.5], o: { w: 8.75, out: 1.75, skin: 'accent' } },
    {
      p: 'off_floors',
      at: [0, 6, 2.5],
      o: {
        w: 14,
        d: 16,
        h: 24,
        rows: 6,
        cols: 4,
        colsSide: 4,
        side: 0.9,
        post: 0.9,
        band: 1.3,
        back: 'none',
        piers: 'wall_alt',
        pierOut: 0.3,
        lip: 1,
        lipOut: 0.5,
        lipSkin: 'wall_alt',
        top: 'grass',
      },
    },
    // The corner.
    {
      p: 'off_glass_prism',
      at: [4.75, 0, -3.25],
      o: { w: 5.5, d: 5.5, h: 33.5, risex: 1.5, risez: 1.5, rows: 8 },
    },
    { p: 'skylight', at: [-2.5, 30, 6] },
    { p: 'tree_spot', at: [5.5, 0, -10] },
    { p: 'tree_spot', at: [-5.5, 0, -10] },
    { p: 'planter', at: [0, 0, -10.5], o: { w: 3.5, d: 1, of: 'sign', skin: 'trim' } },
  ],
};
export default recipe;
