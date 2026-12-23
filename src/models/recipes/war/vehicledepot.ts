import type { Recipe, Use } from '../../kit/recipe';

/** The spanner garage: round-roofed bays in a row, and right across the top of them a giant spanner. */
const bay = (x: number, i: number): Use[] => [
  { p: 'block', at: [x, 0, 2.25], o: { w: 9, d: 16.5, h: 5 } },
  {
    p: 'fac_shed_roof',
    at: [x, 5, 2.25],
    o: {
      shape: 'arch',
      w: 9,
      d: 16.5,
      rise: 3.25,
      eave: 0,
      verge: 0.35,
      skin: 'accent',
      ends: 'wall',
      seams: 1,
    },
  },
  { p: 'roll_door', at: [x, 0.05, -6], o: { w: 6, h: 5, ribs: 4, role: i % 2 ? 'trim' : 'door' } },
  {
    p: 'roll_door',
    at: [x, 0.05, 10.5],
    turn: 4,
    o: { w: 6, h: 5, ribs: 4, role: i % 2 ? 'trim' : 'door' },
  },
];
const recipe: Recipe = {
  v: 1,
  id: 'vehicledepot',
  name: 'Spanner garage',
  w: 48,
  d: 40,
  paint: {
    wall: 'ivory',
    wall_alt: 'drill',
    accent: 'olive',
    awning: 'red',
    sign: 'sunflower',
    door: 'blue',
    metal: 'coal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 48, d: 40, of: 'asphalt' } },
    ...bay(-18, 0),
    ...bay(-9, 1),
    ...bay(0, 2),
    ...bay(9, 3),
    ...bay(18, 4),
    { p: 'pier', at: [0, 0, -6], o: { w: 0.9, h: 6, out: 0.35, skin: 'wall_alt' }, row: [6, 9] },
    { p: 'war_spanner', at: [0, 8.4, 2.25], o: { l: 38, thick: 1.25 } },
    {
      p: 'window',
      at: [22.5, 1.5, 2.25],
      turn: 6,
      o: { w: 2, h: 2, frame: 'flat', bars: 'cross' },
      row: [4, 4],
    },
    {
      p: 'window',
      at: [-22.5, 1.5, 2.25],
      turn: 2,
      o: { w: 2, h: 2, frame: 'flat', bars: 'cross' },
      row: [4, 4],
    },
    // The crane over the test pad behind, and tyres.
    { p: 'fac_gantry', at: [-14, 0.05, 15.75], o: { w: 14, h: 8, d: 4, trolley: 6, rope: 2, skin: 'sign' } },
    { p: 'war_tyres', at: [22.75, 0.05, 14], o: { r: 1, n: 3 } },
    { p: 'war_tyres', at: [-22.5, 0.05, -8.1], o: { r: 1, n: 4 } },
    { p: 'war_sentry', at: [22.5, 0.05, -18.25] },
    { p: 'civ_flag', at: [5.75, 0.05, -18.5], o: { h: 9, w: 2.5 } },
  ],
};
export default recipe;
