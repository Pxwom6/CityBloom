import type { Recipe, Use } from '../kit/recipe';

/** The grand hotel: a pink palace under copper-green roofs, a white front with a dome over it, red awnings and a gold-edged canopy. */
const rows = (
  at: [number, number, number],
  n: number,
  up: number,
  turn: 0 | 2 | 4 | 6 = 0,
  apart = 2.75,
): Use => ({
  p: 'window',
  at,
  turn,
  o: { w: 1.5, h: 2, frame: 'flat' },
  row: [n, apart],
  up: [up, 3.4],
});

const pavilion = (x: number): Use[] => [
  { p: 'block', at: [x, 0, 1.5], o: { w: 7, d: 14, h: 21 } },
  { p: 'band', at: [x, 20.5, 1.5], o: { w: 7, d: 14, style: 'cornice', h: 0.75, out: 0.45 } },
  { p: 'band', at: [x, 4.4, 1.5], o: { w: 7, d: 14, style: 'line', h: 0.4, out: 0.2 } },
  { p: 'hip_roof', at: [x, 21, 1.5], o: { w: 7, d: 14, style: 'mansard', rise: 4, courses: 2, eave: 0.3 } },
  { p: 'hip_roof', at: [x, 26.4, 1.5], o: { w: 5, d: 12, rise: 1.5, courses: 1, eave: 0 } },
  {
    p: 'flower_box',
    at: [x, 11.7, -5.5],
    o: { w: 1.75, skin: 'trim', flowers: 'awning' },
    row: [2, 2.75],
    up: [3, 3.4],
  },
  { p: 'hs_finials', at: [x, 28, 1.5], o: { w: 0, n: 1, size: 2, style: 'spike', skin: 'sign' } },
  { p: 'hs_grand_window', at: [x, 5, -5.5], o: { w: 3.5, h: 5.75, storeys: 2, across: 1, floors: 'accent' } },
  rows([x, 11.9, -5.5], 2, 3, 0, 2.75),
  { p: 'awning', at: [x, 3.9, -5.6], o: { w: 5, out: 1.25, stripes: 7, edge: 0.3 } },
  { p: 'shopfront', at: [x, 0.1, -5.5], o: { w: 5, h: 3, panes: 3, door: 'none', skin: 'trim' } },
];

const recipe: Recipe = {
  v: 1,
  id: 'hotel',
  name: 'Grand hotel',
  w: 32,
  d: 28,
  paint: {
    wall: 'flamingo',
    wall_alt: 'cream',
    roof: 'verdigris',
    accent: 'verdigris',
    awning: 'red',
    sign: 'sunflower',
    door: 'tomato',
    metal: 'verdigris',
    wood: 'larch',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 32, d: 28, of: 'paving' } },

    // The palace: a long middle between two pavilions.
    { p: 'block', at: [0, 0, 2], o: { w: 16, d: 11, h: 18 } },
    { p: 'band', at: [0, 17.5, 2], o: { w: 16, d: 11, style: 'cornice', h: 0.75, out: 0.4 } },
    {
      p: 'hip_roof',
      at: [0, 18, 2],
      o: { w: 16, d: 11, style: 'mansard', rise: 3.5, courses: 2, eave: 0.3 },
    },
    { p: 'hip_roof', at: [0, 22.75, 2], o: { w: 14, d: 9, rise: 1.5, courses: 1, eave: 0 } },
    { p: 'band', at: [0, 4.4, 2], o: { w: 16, d: 11, style: 'line', h: 0.4, out: 0.2 } },
    ...pavilion(11),
    ...pavilion(-11),

    // Its middle: a dome over the door.
    { p: 'block', at: [0, 0, -3], o: { w: 7, d: 3, h: 20, skin: 'trim' } },
    { p: 'band', at: [0, 19.5, -2], o: { w: 7, d: 5, style: 'cornice', h: 0.75, out: 0.45 } },
    { p: 'block', at: [0, 18, 0.25], o: { w: 7.5, d: 7.5, h: 5.25, skin: 'trim', top: 'paving' } },
    {
      p: 'hs_grand_dome',
      at: [0, 23.25, 0.25],
      o: { r: 3.5, drum: 1.75, h: 3.5, sides: 10, windows: false },
    },
    { p: 'civ_flag', at: [0, 26, 0.25], o: { h: 9.5, w: 2.75 } },
    {
      p: 'hs_grand_window',
      at: [0, 5.5, -4.5],
      o: { w: 4.5, h: 12.75, storeys: 3, across: 2, band: 0.7, floors: 'accent' },
    },

    // The canopy, gold on gold, and the red carpet.
    { p: 'door', at: [0, 0.25, -4.5], o: { w: 3, h: 3.5, top: 'round', glass: 'full', leaves: 2 } },
    { p: 'stairs', at: [0, 0, -4.5], o: { w: 6, n: 1, rise: 0.25 } },
    { p: 'canopy', at: [0, 4.2, -4.5], o: { w: 8, out: 5, h: 0.75, posts: 2, tall: 4, skin: 'awning' } },
    {
      p: 'hs_front_ledge',
      at: [0, 4.9, -9.4],
      o: { w: 8.25, h: 0.35, out: 0.2, style: 'board', skin: 'sign' },
    },
    { p: 'panel', at: [0, 0.1, -4.5], o: { w: 2, h: 0.25, skin: 'accent' } },

    // Windows, floor by floor.
    rows([5.6, 5.1, -3.5], 1, 4),
    rows([-5.6, 5.1, -3.5], 1, 4),
    rows([0, 5.1, 7.5], 5, 4, 4, 3),
    rows([11, 5.1, 8.5], 2, 5, 4, 2.75),
    rows([-11, 5.1, 8.5], 2, 5, 4, 2.75),
    rows([14.5, 5.1, 1.5], 4, 5, 6, 3.25),
    rows([-14.5, 5.1, 1.5], 4, 5, 2, 3.25),
    { p: 'flower_box', at: [5.6, 4.9, -3.5], o: { w: 1.75, skin: 'trim', flowers: 'awning' }, up: [4, 3.4] },
    { p: 'flower_box', at: [-5.6, 4.9, -3.5], o: { w: 1.75, skin: 'trim', flowers: 'awning' }, up: [4, 3.4] },

    // A terrace with a pool behind.
    { p: 'ground', at: [0, 0, 11], o: { w: 12, d: 4.5, of: 'water', layer: 2 } },
    { p: 'roof_kerb', at: [0, 0.05, 11], o: { w: 12.5, d: 5, h: 0.3, wide: 0.5 } },
    { p: 'parasol', at: [0, 0.05, 11], o: { r: 1.25 }, row: [2, 17] },
    {
      p: 'shopfront',
      at: [0, 0.1, 7.5],
      turn: 4,
      o: { w: 12, h: 3, panes: 5, door: 'middle', skin: 'trim' },
    },

    // Clipped trees by the door.
    { p: 'topiary', at: [0, 0.05, -10.5], o: { shape: 'cone', r: 0.9, h: 3 }, row: [2, 12] },
    { p: 'topiary', at: [0, 0.05, -7.5], o: { shape: 'cone', r: 0.9, h: 3 }, row: [2, 12] },
    { p: 'hedge', at: [0, 0.05, -13], o: { w: 8, h: 0.75 }, row: [2, 20] },
    { p: 'tree_spot', at: [-13, 0, -10] },
    { p: 'tree_spot', at: [13, 0, -10] },
  ],
};
export default recipe;
