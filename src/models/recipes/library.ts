import type { Recipe } from '../kit/recipe';

/** The stack of books: four great books left one on another, windows between their pages, and the way in at the lowest spine. */
const recipe: Recipe = {
  v: 1,
  id: 'library',
  name: 'Stack of books',
  w: 20,
  d: 20,
  paint: {
    wall: 'ivory',
    wall_alt: 'cream',
    accent: 'teal',
    awning: 'red',
    sign: 'sunflower',
    door: 'navy',
    wood: 'oak',
    metal: 'plum',
    roof: 'verdigris',
    trim: 'snow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 20, d: 20, of: 'grass' } },
    { p: 'ground', at: [0, 0, -8], o: { w: 7, d: 4, of: 'paving', layer: 1 } },

    // The books.
    { p: 'civ_book', at: [0, 0.05, 0], o: { w: 17, d: 12.5, h: 4.5, skin: 'awning' } },
    { p: 'civ_book', at: [0, 4.55, 0], o: { w: 14.5, d: 11, h: 3.5, askew: 7, skin: 'accent' } },
    {
      p: 'civ_book',
      at: [0, 8.05, 0],
      o: { w: 15.5, d: 10.5, h: 3.5, askew: -5, skin: 'sign', bands: 'awning' },
    },
    {
      p: 'civ_book',
      at: [0, 11.55, 0],
      o: { w: 12, d: 8.5, h: 2.5, askew: 12, skin: 'door', windows: false },
    },

    // The way in, through the spine of the lowest.
    { p: 'panel', at: [0, 0, -6.05], o: { w: 4.5, h: 4, out: 0.4, skin: 'trim' } },
    { p: 'door', at: [0, 0.5, -6.45], o: { w: 2.5, h: 3, top: 'round', glass: 'full', leaves: 2 } },
    { p: 'porch', at: [0, 0, -6.4], o: { w: 4.5, out: 1.75, h: 3.75, stairs: 2, step: 0.5, floor: 'trim' } },
    { p: 'shop_lantern', at: [0, 0.1, -9], o: { r: 0.3 }, row: [2, 5.5] },

    // Somewhere to read, behind.
    { p: 'seat', at: [0, 0.1, 8.5], turn: 4, o: {}, row: [2, 5] },
    { p: 'topiary', at: [0, 0.1, -8.5], o: { shape: 'ball', r: 0.75, h: 1.75 }, row: [2, 7.5] },
    { p: 'hedge', at: [0, 0.1, -9.5], o: { w: 5, h: 0.75 }, row: [2, 13] },
    { p: 'civ_flag', at: [-8.5, 0.05, -8], o: { h: 8, w: 2 }, flip: true },
    { p: 'tree_spot', at: [-8.25, 0, 8.25] },
    { p: 'tree_spot', at: [8.25, 0, 8.25] },
  ],
};
export default recipe;
