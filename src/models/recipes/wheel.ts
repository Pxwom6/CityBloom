import type { Recipe } from '../kit/recipe';

/** The big wheel: a dozen bright cabins on a white wheel, a striped ticket booth, and lamps along the way in. */
const recipe: Recipe = {
  v: 1,
  id: 'wheel',
  name: 'Big wheel',
  w: 40,
  d: 32,
  paint: {
    wall: 'ivory',
    wall_alt: 'cream',
    accent: 'teal',
    awning: 'red',
    sign: 'sunflower',
    door: 'blue',
    metal: 'verdigris',
    roof: 'verdigris',
    wood: 'larch',
    shop_glass: 'sunflower',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 40, d: 32, of: 'paving' } },
    { p: 'block', at: [0, 0, 1], o: { w: 26, d: 15, h: 0.5, top: 'wood', skin: 'trim' } },
    {
      p: 'civ_wheel',
      at: [0, 0.5, 1],
      o: { r: 17, foot: 1.5, n: 12, leg: 'trim', rim: 'trim', spoke: 'metal' },
    },

    // The way in, under a string of lamps.
    { p: 'flat_archway', at: [0, 0, -13.5], o: { w: 7, d: 1, h: 5, aw: 4.5, ah: 4, skin: 'accent' } },
    { p: 'hs_sun_crest', at: [0, 4.5, -13.5], o: { r: 2.5, rays: 9, second: 'awning' } },
    { p: 'stairs', at: [0, 0, -6.5], o: { w: 5, n: 1, rise: 0.25 } },

    // Tickets, and sweets for the queue.
    { p: 'market_tent', at: [13.5, 0, -10.5], o: { w: 5, d: 5, h: 2.75, rise: 2.25, stripes: 4 } },
    {
      p: 'market_tent',
      at: [-13.5, 0, -10.5],
      o: { w: 5, d: 5, h: 2.75, rise: 2.25, stripes: 4, skin: 'sign' },
    },
    { p: 'civ_flag', at: [-8, 0.05, -14], o: { h: 9, w: 2.5 } },
    { p: 'civ_flag', at: [8, 0.05, -14], o: { h: 9, w: 2.5 } },
    {
      p: 'planter',
      at: [0, 0.05, -14.75],
      o: { w: 5, d: 1.25, h: 0.75, skin: 'trim', of: 'awning' },
      row: [2, 27],
    },
    {
      p: 'planter',
      at: [0, 0.05, 13.5],
      o: { w: 3, d: 3, h: 0.75, skin: 'trim', of: 'grass', tall: 0.25 },
      row: [4, 11],
    },
    { p: 'tree_spot', at: [0, 0.5, 13.5], row: [4, 11] },
    { p: 'seat', at: [0, 0.05, -8.5], turn: 4, o: { w: 2.5, skin: 'accent' }, row: [2, 15] },
  ],
};
export default recipe;
