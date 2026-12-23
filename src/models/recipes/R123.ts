import type { Recipe, Use } from '../kit/recipe';

/** The twin domes: a white palace of flats round a pool, a green dome on each front corner. */
const tower = (s: number): Use[] => {
  const [x, z, r] = [s * 8.25, -7.25, 3.25];
  const c = r * Math.SQRT1_2;
  const windows = (at: [number, number, number], turn: number): Use => ({
    p: 'window',
    at,
    turn,
    o: { w: 1.5, h: 1.9, top: 'arch' },
    up: [3, 3.4],
  });
  return [
    { p: 'block', at: [x, 0, -2.5], o: { w: 6, d: 8, h: 12.5, top: 'paving' } },
    { p: 'turret', at: [x, 0, z], o: { r, h: 14.5, sides: 8, skin: 'wall' } },
    { p: 'turret_band', at: [x, 13.75, z], o: { r, h: 0.75, out: 0.35, sides: 8 } },
    { p: 'dome', at: [x, 14.5, z], o: { r, h: 3.75, sides: 8 } },
    {
      p: 'cone_roof',
      at: [x, 18.1, z],
      o: { r: 0.5, rise: 1.5, eave: 0, courses: 1, sides: 6, flared: false },
    },
    windows([x, 4.4, z - r], 0),
    windows([x - c, 4.4, z - c], 1),
    windows([x + c, 4.4, z - c], 7),
    { p: 'door', at: [x, 0.1, z - r], o: { w: 1.5, h: 2.75, top: 'round', glass: 'light' } },
    { p: 'window', at: [x - c, 0.8, z - c], turn: 1, o: { w: 1.5, h: 2, frame: 'thin' } },
    { p: 'window', at: [x + c, 0.8, z - c], turn: 7, o: { w: 1.5, h: 2, frame: 'thin' } },
    { p: 'flat_rim', at: [x, 12.5, -1.75], o: { w: 6, d: 6.5, h: 0.75, sides: 'all but the back' } },
  ];
};
const recipe: Recipe = {
  v: 1,
  id: 'R123',
  name: 'Twin-dome flats',
  w: 24,
  d: 24,
  paint: {
    wall: 'white',
    wall_alt: 'blush',
    roof: 'verdigris',
    accent: 'verdigris',
    trim: 'snow',
    door: 'navy',
    awning: 'blue',
    sign: 'yellow',
    metal: 'coal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'paving' } },
    { p: 'ground', at: [0, 0, 10.25], o: { w: 23.5, d: 3, layer: 1 } },
    { p: 'ground', at: [0, 0, -5.5], o: { w: 9.5, d: 12, layer: 1 } },
    { p: 'ground', at: [0, 0, -5.5], o: { w: 5, d: 9.5, of: 'water', layer: 2 } },
    { p: 'topiary', at: [0, 0, -9.5], o: { shape: 'cone', r: 0.6, h: 2.25 }, row: [2, 7.5] },

    // The back range, its door at the pool's end, and the two wings that come forward from it.
    { p: 'block', at: [0, 0, 5], o: { w: 23, d: 7, h: 12.5, top: 'paving' } },
    ...tower(1),
    ...tower(-1),
    { p: 'flat_cornice', at: [0, 3.6, 1.5], o: { w: 10.5, h: 0.35, out: 0.2, style: 'line' } },
    { p: 'flat_cornice', at: [0, 11.75, 1.5], o: { w: 10.5, h: 0.85, out: 0.4 } },
    { p: 'flat_rim', at: [0, 12.5, 5], o: { w: 23, d: 7, h: 0.75, sides: 'all but the front' } },
    { p: 'pillars', at: [0, 0, 0.25], o: { w: 5, n: 2, r: 0.35, h: 3.25 } },
    { p: 'canopy', at: [0, 3.25, 1.5], o: { w: 5.5, out: 1.75, h: 0.4 } },
    { p: 'door', at: [0, 0.1, 1.5], o: { w: 2, h: 2.75, top: 'round', glass: 'light', leaves: 2 } },
    { p: 'window', at: [0, 4.4, 1.5], o: { w: 1.5, h: 2 }, row: [4, 2.5], up: [2, 3.4] },

    {
      p: 'window',
      at: [0, 4.4, 8.5],
      turn: 4,
      o: { w: 1.75, h: 1.9, frame: 'flat' },
      row: [5, 4.25],
      up: [3, 3.2],
    },
    { p: 'window', at: [0, 0.9, 8.5], turn: 4, o: { w: 1.75, h: 1.9, frame: 'flat' }, row: [5, 4.25] },
    {
      p: 'window',
      at: [11.5, 1, 5],
      turn: 6,
      o: { w: 1, h: 1.9, frame: 'flat' },
      row: [2, 3.25],
      up: [3, 3.4],
    },
    {
      p: 'window',
      at: [-11.5, 1, 5],
      turn: 2,
      o: { w: 1, h: 1.9, frame: 'flat' },
      row: [2, 3.25],
      up: [3, 3.4],
    },
    {
      p: 'window',
      at: [11.25, 1, -1.5],
      turn: 6,
      o: { w: 1, h: 1.9, frame: 'flat' },
      row: [2, 2.5],
      up: [3, 3.4],
    },
    {
      p: 'window',
      at: [-11.25, 1, -1.5],
      turn: 2,
      o: { w: 1, h: 1.9, frame: 'flat' },
      row: [2, 2.5],
      up: [3, 3.4],
    },
    {
      p: 'window',
      at: [5.25, 4.4, -2],
      turn: 2,
      o: { w: 1, h: 1.9, frame: 'flat' },
      row: [2, 2.75],
      up: [2, 3.4],
    },
    {
      p: 'window',
      at: [-5.25, 4.4, -2],
      turn: 6,
      o: { w: 1, h: 1.9, frame: 'flat' },
      row: [2, 2.75],
      up: [2, 3.4],
    },
    { p: 'tree_spot', at: [-7, 0, 10.25] },
  ],
};
export default recipe;
