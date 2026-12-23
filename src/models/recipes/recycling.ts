import type { Recipe } from '../kit/recipe';

/** The three giant bins: green for bottles, blue for paper, yellow for tins, each as tall as a house. */
const recipe: Recipe = {
  v: 1,
  id: 'recycling',
  name: 'Three giant bins',
  w: 32,
  d: 32,
  paint: {
    wall: 'ivory',
    roof: 'verdigris',
    trim: 'snow',
    accent: 'blue',
    door: 'leaf',
    sign: 'yellow',
    awning: 'tomato',
    metal: 'gunmetal',
    wood: 'crust',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 32, d: 32, of: 'grass' } },
    { p: 'ground', at: [0, 0, -5], o: { w: 32, d: 22, of: 'paving', layer: 1 } },
    {
      p: 'util_giant_bin',
      at: [10.25, 0, -2.5],
      o: { w: 9, d: 8.5, h: 11, of: 'paper', a: 'trim', b: 'wood' },
    },
    {
      p: 'util_giant_bin',
      at: [0, 0, -2.5],
      o: { w: 9, d: 8.5, h: 12, of: 'bottles', skin: 'hedge', a: 'accent', b: 'awning' },
    },
    {
      p: 'util_giant_bin',
      at: [-10.25, 0, -2.5],
      o: { w: 9, d: 8.5, h: 11, of: 'tins', skin: 'sign', a: 'metal', b: 'awning' },
    },
    { p: 'roll_door', at: [0, 0, -6.75], o: { w: 3.5, h: 4, ribs: 4, role: 'trim' }, row: [3, 10.25] },
    { p: 'window', at: [2.9, 1.25, -6.75], o: { w: 1.25, h: 2 }, row: [3, 10.25] },
    { p: 'window', at: [-2.9, 1.25, -6.75], o: { w: 1.25, h: 2 }, row: [3, 10.25] },
    { p: 'util_arrows', at: [0, 0.15, -11.75], o: { s: 7, lies: true, out: 0.05 } },
    { p: 'util_arrows', at: [0, 7.25, -6.75], o: { s: 2.75, out: 0.15 }, row: [3, 10.25] },
    { p: 'util_lodge', at: [-13, 0, -12.75], o: { w: 4, d: 3.5, h: 3, rise: 1.5, windows: 1 } },
  ],
};
export default recipe;
