import type { Recipe } from '../kit/recipe';

/** The star fountain: a gold star laid in the paving, a tall fountain at its heart, and a café in the corner. */
const recipe: Recipe = {
  v: 1,
  id: 'plaza',
  name: 'Star fountain',
  w: 24,
  d: 24,
  paint: {
    wall: 'ivory',
    wall_alt: 'cream',
    accent: 'verdigris',
    awning: 'red',
    sign: 'sunflower',
    door: 'verdigris',
    roof: 'verdigris',
    metal: 'verdigris',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'paving' } },
    {
      p: 'civ_badge',
      at: [0, 0.05, 0],
      o: { shape: 'star', s: 19, back: 'disc', lies: true, out: 0.1, skin: 'sign', under: 'accent' },
    },
    {
      p: 'civ_fountain',
      at: [0, 0.05, 0],
      o: { r: 3.75, h: 8, bowls: 2, spray: 8, sides: 12, bowl: 'trim' },
    },

    // The café.
    { p: 'block', at: [9.25, 0, -6], o: { w: 4, d: 6, h: 3.25 } },
    { p: 'band', at: [9.25, 0, -6], o: { w: 4, d: 6, style: 'plinth', h: 0.5, out: 0.15, skin: 'accent' } },
    {
      p: 'hat_roof',
      at: [9.25, 3.25, -6],
      o: { style: 'bell', w: 4, d: 6, rise: 2, eave: 0.4, courses: 0, skin: 'accent', edge: 'trim' },
    },
    { p: 'giant_cup', at: [9.25, 5, -6], o: { size: 1.75, stripe: 'awning' } },
    {
      p: 'shopfront',
      at: [7.25, 0.1, -6],
      turn: 6,
      flip: true,
      o: { w: 5, h: 2.5, panes: 2, door: 'middle' },
    },
    { p: 'awning', at: [7.15, 3.1, -6], turn: 2, o: { w: 5.5, out: 1.25, stripes: 7, edge: 0.3 } },
    { p: 'shopfront', at: [9.25, 0.1, -9], o: { w: 3, h: 2.5, panes: 1, door: 'none' } },
    { p: 'awning', at: [9.25, 3.1, -9.1], o: { w: 3.5, out: 1, stripes: 5, edge: 0.3 } },
    { p: 'window', at: [11.25, 1, -6], turn: 6, o: { w: 1.5, h: 1.5, frame: 'flat' }, row: [2, 2.5] },
    { p: 'parasol', at: [10.25, 0.05, -1.25], o: { r: 1.25 } },
    { p: 'parasol', at: [8.5, 0.05, 0.75], o: { r: 1.25, skin: 'sign' } },

    // Trees in tubs, seats, and the flag.
    { p: 'planter', at: [-9.5, 0.05, -8], o: { w: 3, d: 3, h: 0.75, skin: 'trim', of: 'grass', tall: 0.25 } },
    { p: 'planter', at: [-9.5, 0.05, 8], o: { w: 3, d: 3, h: 0.75, skin: 'trim', of: 'grass', tall: 0.25 } },
    { p: 'planter', at: [9.5, 0.05, 8.5], o: { w: 3, d: 3, h: 0.75, skin: 'trim', of: 'grass', tall: 0.25 } },
    { p: 'tree_spot', at: [-9.5, 0.5, -8] },
    { p: 'tree_spot', at: [-9.5, 0.5, 8] },
    { p: 'tree_spot', at: [9.5, 0.5, 8.5] },
    { p: 'seat', at: [-9.5, 0.05, -5.25], turn: 4, o: { w: 2.5, skin: 'accent' } },
    { p: 'seat', at: [-9.5, 0.05, 5.25], o: { w: 2.5, skin: 'accent' } },
    { p: 'civ_flag', at: [-10.75, 0.05, 11], o: { h: 9, w: 2.5 }, flip: true },
    { p: 'civ_flag', at: [11, 0.05, -10.75], o: { h: 9, w: 2.5 } },
  ],
};
export default recipe;
