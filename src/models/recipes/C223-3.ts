import type { Recipe } from '../kit/recipe';

/** The crystals: three points of pale glass growing from a rock of shops, the tallest lit at its tip. */
const recipe: Recipe = {
  v: 1,
  id: 'C223-3',
  name: 'Crystal tower',
  w: 16,
  d: 24,
  paint: {
    wall: 'lilac',
    wall_alt: 'white',
    glass: 'periwinkle',
    shop_glass: 'pool',
    accent: 'plum',
    door: 'plum',
    awning: 'blue',
    metal: 'gunmetal',
    trim: 'snow',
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
        corner: 'cut',
        r: 3.5,
        inx: 0.5,
        inz: 0.5,
        rows: 1,
        pane: 3,
        side: 0.4,
        foot: 0.6,
        head: 1.1,
        band: 0.1,
        on: 'not_front',
        glass: 'shop_glass',
        skin: 'metal',
        lip: 0,
      },
    },
    { p: 'off_portal', at: [0, 0, -5.5], o: { w: 5, h: 5.75, out: 1.25, top: 'peak', skin: 'accent' } },
    { p: 'off_crystal', at: [-0.75, 6, 3.5], o: { r: 5, h: 68, tip: 19, swell: 0.75, rows: 16, cols: 1 } },
    {
      p: 'off_crystal',
      at: [3.25, 6, 0],
      o: { r: 3.25, h: 34, tip: 11, swell: 0.25, leanx: 0.5, leanz: -0.5, rows: 8, cols: 1, tox: 1 },
    },
    {
      p: 'off_crystal',
      at: [-3.75, 6, -0.5],
      o: { r: 2.75, h: 18, tip: 8, swell: 0.25, leanx: -0.5, leanz: -0.5, rows: 4, cols: 1 },
    },
    { p: 'tree_spot', at: [5.5, 0, -10] },
    { p: 'tree_spot', at: [-5.5, 0, -10] },
    { p: 'planter', at: [0, 0, -10.5], o: { w: 3.5, d: 1, of: 'accent', skin: 'trim' } },
  ],
};
export default recipe;
