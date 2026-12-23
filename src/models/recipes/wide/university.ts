import type { Recipe, Use } from '../../kit/recipe';

/** The domed library and its quad: a green dome over a round reading room, two long halls either side of the lawn, and a gold-tipped gate. */
const rows = (at: [number, number, number], n: number, turn: 0 | 2 | 4 | 6, apart = 3, up = 3): Use => ({
  p: 'window',
  at,
  turn,
  o: { w: 1.5, h: 2, frame: 'flat', top: 'arch' },
  row: [n, apart],
  up: [up, 3.4],
});

const hall = (s: 1 | -1): Use[] => {
  const x = s * 24.5;
  const [quad, out] = s > 0 ? ([2, 6] as const) : ([6, 2] as const);
  return [
    { p: 'block', at: [x, 0, -4], o: { w: 11, d: 30, h: 10.5 } },
    { p: 'band', at: [x, 0, -4], o: { w: 11, d: 30, style: 'plinth', h: 1, out: 0.25, skin: 'wall_alt' } },
    { p: 'band', at: [x, 9.9, -4], o: { w: 11, d: 30, style: 'cornice', h: 0.75, out: 0.4 } },
    {
      p: 'fac_shed_roof',
      at: [x, 10.5, -4],
      o: { w: 11, d: 30, rise: 4, eave: 0.6, verge: 0.4, seams: 0, ends: 'wall', thick: 0.4 },
    },
    // Its front: a tall window under a round one, and a gold star on the ridge.
    { p: 'hs_grand_window', at: [x, 2, -19], o: { w: 5, h: 7.5, storeys: 2, across: 2, floors: 'accent' } },
    { p: 'round_window', at: [x, 12, -19], o: { r: 1 } },
    { p: 'civ_belfry', at: [x, 14.2, -4], o: { w: 3, h: 1.75, rise: 3 } },
    // A gabled door on the quad.
    { p: 'block', at: [x - s * 6, 0, -4], o: { w: 2, d: 6, h: 9 } },
    {
      p: 'fac_shed_roof',
      at: [x - s * 5, 9, -4],
      turn: 2,
      o: { w: 6, d: 4.5, rise: 2.75, eave: 0.3, verge: 0.3, seams: 0, ends: 'wall', thick: 0.35 },
    },
    {
      p: 'door',
      at: [x - s * 7, 0.5, -4],
      turn: quad,
      o: { w: 2.25, h: 3.25, top: 'round', glass: 'light', leaves: 2 },
    },
    { p: 'window', at: [x - s * 7, 4.75, -4], turn: quad, o: { w: 2, h: 3, top: 'arch', frame: 'moulded' } },
    rows([x - s * 5.5, 1.25, -12.75], 4, quad),
    rows([x - s * 5.5, 1.25, 4.75], 4, quad),
    rows([x + s * 5.5, 1.25, -4], 9, out),
    rows([x, 1.25, 11], 3, 4),
  ];
};

const recipe: Recipe = {
  v: 1,
  id: 'university',
  name: 'Domed library and quad',
  w: 64,
  d: 48,
  paint: {
    wall: 'oat',
    wall_alt: 'ivory',
    roof: 'verdigris',
    accent: 'verdigris',
    awning: 'red',
    sign: 'sunflower',
    door: 'navy',
    metal: 'verdigris',
    wood: 'oak',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 32, d: 48 }, row: [2, 32] },

    // The quad: a lawn, and paths from corner to corner of it.
    { p: 'ground', at: [0, 0, -8.5], o: { w: 4, d: 30, of: 'paving', layer: 1 } },
    { p: 'ground', at: [0, 0, -4], o: { w: 34, d: 3, of: 'paving', layer: 1 } },
    { p: 'civ_pond', at: [0, 0.05, -10], o: { w: 5, d: 5, path: 1.5, wavy: 0, pads: 0 } },
    { p: 'civ_fountain', at: [0, 0.05, -10], o: { r: 2.5, h: 4.5, sides: 10 } },

    ...hall(1),
    ...hall(-1),

    // The library: a round reading room, its dome, and a porch of columns.
    { p: 'hs_round_hall', at: [0, 0, 12.25], o: { r: 10.5, h: 11, sides: 12, awnings: false } },
    { p: 'hs_grand_dome', at: [0, 11, 12.25], o: { r: 8.5, drum: 3, h: 7.5, sides: 12 } },
    { p: 'civ_flag', at: [0, 30, 12.25], o: { h: 3.5, w: 2.5 } },
    { p: 'block', at: [0, 0, 2], o: { w: 16, d: 9, h: 1.25, skin: 'wall_alt', top: 'paving' } },
    { p: 'stairs', at: [0, 0, -2.5], o: { w: 14, n: 3, rise: 1.25, tread: 0.5 } },
    { p: 'pillars', at: [0, 1.25, -1.25], o: { w: 13, n: 6, r: 0.5, h: 7.5, sides: 8, skin: 'trim' } },
    { p: 'block', at: [0, 8.7, 1.75], o: { w: 15.5, d: 7.5, h: 1.25, skin: 'wall_alt' } },
    {
      p: 'fac_shed_roof',
      at: [0, 9.95, 2.25],
      o: { w: 15.5, d: 8.5, rise: 3.5, eave: 0.4, verge: 0.5, seams: 0, ends: 'wall_alt', thick: 0.45 },
    },
    { p: 'civ_badge', at: [0, 11.35, -2], o: { shape: 'star', s: 2.25, out: 0.3, skin: 'sign' } },
    { p: 'door', at: [0, 1.25, 1.9], o: { w: 3, h: 4.5, top: 'round', glass: 'over', leaves: 2 } },

    // The gate, and railings along the road.
    { p: 'flat_archway', at: [0, 0, -22.5], o: { w: 8, d: 1.5, h: 6.5, aw: 4, ah: 5, skin: 'wall' } },
    {
      p: 'hs_crest',
      at: [0, 6.5, -22.5],
      o: { w: 8, h: 1.75, base: 0.25, d: 1.5, shape: 'hump', skin: 'wall' },
    },
    { p: 'civ_star', at: [0, 8, -22.5], o: { s: 2 } },
    { p: 'low_wall', at: [17.75, 0, -22.75], o: { w: 26.5, h: 1, skin: 'wall_alt' } },
    { p: 'low_wall', at: [-17.75, 0, -22.75], o: { w: 26.5, h: 1, skin: 'wall_alt' } },
    {
      p: 'hs_finials',
      at: [17.75, 0.95, -22.75],
      o: { w: 24, n: 7, size: 1.25, style: 'spike', skin: 'sign' },
    },
    {
      p: 'hs_finials',
      at: [-17.75, 0.95, -22.75],
      o: { w: 24, n: 7, size: 1.25, style: 'spike', skin: 'sign' },
    },

    // Trees on the lawn, and benches under them.
    { p: 'seat', at: [0, 0.05, -14.75], turn: 4, o: { w: 2.25 }, row: [2, 12] },
    { p: 'tree_spot', at: [-10, 0, -15] },
    { p: 'tree_spot', at: [10, 0, -15] },
    { p: 'tree_spot', at: [-10, 0, -8.5] },
    { p: 'tree_spot', at: [10, 0, -8.5] },
    { p: 'tree_spot', at: [-13, 0, 3] },
    { p: 'tree_spot', at: [13, 0, 3] },
    { p: 'tree_spot', at: [-15, 0, 19] },
    { p: 'tree_spot', at: [14.5, 0, 20] },
    { p: 'tree_spot', at: [-27, 0, 19] },
  ],
};
export default recipe;
