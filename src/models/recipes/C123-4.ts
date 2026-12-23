import type { Recipe, Use } from '../kit/recipe';

/** The domed grand store: the finest shop in town, a great green dome over it and a little one on each front corner. */
const corner = (x: number): Use[] => [
  { p: 'block', at: [x, 0, -8.5], o: { w: 4.75, d: 4.75, h: 18, skin: 'wall_alt', top: 'paving' } },
  { p: 'window', at: [x, 5, -10.875], o: { w: 2, h: 2.5, top: 'arch', frame: 'moulded' }, up: [3, 3.6] },
  { p: 'window', at: [x, 0.75, -10.875], o: { w: 2.5, h: 2.75, top: 'arch', frame: 'moulded' } },
  { p: 'hs_rim', at: [x, 17.25, -8.5], o: { w: 4.75, d: 4.75, h: 1.25, out: 0.4, sunk: 0.4 } },
  { p: 'dome', at: [x, 18, -8.5], o: { r: 1.75, h: 2.25, sides: 8, skin: 'metal' } },
  { p: 'hs_finials', at: [x, 20, -8.5], o: { n: 1, w: 0, size: 1, style: 'spike', skin: 'sign' } },
];

const recipe: Recipe = {
  v: 1,
  id: 'C123-4',
  name: 'Domed grand store',
  w: 24,
  d: 24,
  paint: {
    wall: 'white',
    wall_alt: 'ivory',
    roof: 'slate',
    accent: 'teal',
    awning: 'blue',
    sign: 'yellow',
    door: 'navy',
    metal: 'verdigris',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'paving' } },
    { p: 'block', at: [0, 0, 0.5], o: { w: 21.5, d: 20, h: 16.5, top: 'paving' } },
    ...corner(8.75),
    ...corner(-8.75),
    { p: 'hs_rim', at: [0, 15.75, 0.5], o: { w: 21.5, d: 20, h: 1.25, out: 0.5, sunk: 0.5 } },

    // The great door, and three great windows between columns.
    { p: 'door', at: [0, 0.25, -9.5], o: { w: 3, h: 3.5, top: 'round', glass: 'full', leaves: 2 } },
    { p: 'stairs', at: [0, 0, -9.5], o: { w: 4.5, n: 2, rise: 0.25 } },
    {
      p: 'shopfront',
      at: [0, 0.1, -9.5],
      o: { w: 3.75, h: 3.25, panes: 2, door: 'none', skin: 'trim' },
      row: [2, 8.6],
    },
    { p: 'awning', at: [0, 4.05, -9.6], o: { w: 4, out: 1.25, stripes: 5, edge: 0.3 }, row: [3, 4.3] },
    {
      p: 'hs_grand_window',
      at: [0, 4.75, -9.5],
      o: { w: 3.5, h: 10, storeys: 3, across: 2, band: 0.7, floors: 'metal' },
      row: [3, 4.3],
    },
    { p: 'pillars', at: [0, 4.5, -9.9], o: { w: 9.5, n: 4, r: 0.25, h: 11, sides: 6, style: 'post' } },

    // The dome.
    { p: 'hs_grand_dome', at: [0, 16.5, 0.5], o: { r: 6, drum: 2.5, h: 6, sides: 12 } },
    { p: 'skylight', at: [0, 16.5, 8.3], o: { w: 3, d: 2, h: 1 }, row: [2, 8] },

    // The sides and the back.
    {
      p: 'window',
      at: [10.75, 5, 2.25],
      turn: 6,
      o: { w: 2, h: 2.5, frame: 'flat' },
      row: [4, 4],
      up: [3, 3.6],
    },
    {
      p: 'window',
      at: [-10.75, 5, 2.25],
      turn: 2,
      o: { w: 2, h: 2.5, frame: 'flat' },
      row: [4, 4],
      up: [3, 3.6],
    },
    { p: 'window', at: [11.125, 5, -8.5], turn: 6, o: { w: 2, h: 2.5, frame: 'flat' }, up: [3, 3.6] },
    { p: 'window', at: [-11.125, 5, -8.5], turn: 2, o: { w: 2, h: 2.5, frame: 'flat' }, up: [3, 3.6] },
    { p: 'window', at: [10.75, 0.75, 2.25], turn: 6, o: { w: 4, h: 2.75, frame: 'flat' }, row: [3, 5.25] },
    { p: 'window', at: [-10.75, 0.75, 2.25], turn: 2, o: { w: 4, h: 2.75, frame: 'flat' }, row: [3, 5.25] },
    { p: 'window', at: [0, 5, 10.5], turn: 4, o: { w: 2, h: 2.5, frame: 'flat' }, row: [5, 4], up: [3, 3.6] },
    { p: 'roll_door', at: [0, 0.05, 10.5], turn: 4, o: { w: 4, h: 3, ribs: 3 }, row: [2, 9] },
    { p: 'door', at: [0, 0.1, 10.5], turn: 4, o: { w: 1.5, h: 2.25 } },
  ],
};
export default recipe;
