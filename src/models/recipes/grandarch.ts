import type { Recipe } from '../kit/recipe';

/** The arch of rings: ivory, gold and copper green, ring inside ring, with a gold star on the last. */
const recipe: Recipe = {
  v: 1,
  id: 'grandarch',
  name: 'Arch of rings',
  w: 48,
  d: 32,
  paint: {
    wall: 'ivory',
    wall_alt: 'stone',
    accent: 'verdigris',
    awning: 'red',
    sign: 'sunflower',
    metal: 'verdigris',
    roof: 'verdigris',
    shop_glass: 'sunflower',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 48, d: 32, of: 'paving' } },
    { p: 'ground', at: [0, 0, 0], o: { w: 11, d: 32, of: 'asphalt', layer: 1 } },
    { p: 'block', at: [0, 0, 1], o: { w: 10, d: 15, h: 1.25, top: 'paving', skin: 'wall_alt' } },
    {
      p: 'civ_ring_arch',
      at: [0, 0, 1],
      o: {
        span: 15,
        legs: 11.5,
        rings: 3,
        wide: 3.25,
        d: 13,
        step: 1.5,
        flats: 12,
        a: 'sign',
        b: 'metal',
        c: 'wall',
        studs: 17,
        stud: 'shop_glass',
      },
    },
    { p: 'civ_star', at: [0, 28.5, 1], o: { s: 8 } },

    { p: 'civ_fountain', at: [0, 0.05, -9.5], o: { r: 3, h: 4 }, row: [2, 32] },
    {
      p: 'planter',
      at: [0, 0.05, 12],
      o: { w: 3, d: 3, h: 0.75, skin: 'trim', of: 'grass', tall: 0.25 },
      row: [4, 13],
    },
    { p: 'tree_spot', at: [0, 0.5, 12], row: [4, 13] },
    { p: 'civ_flag', at: [0, 0.05, -13], o: { h: 10, w: 2.75 }, row: [2, 18] },
  ],
};
export default recipe;
