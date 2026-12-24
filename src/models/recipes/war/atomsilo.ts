import type { Recipe, Use } from '../../kit/recipe';

/** The sunflower in the lawn: what looks like a prize flower from above has a lid in the middle of it. */
const corner = (x: 1 | -1, z: 1 | -1): Use[] => [
  { p: 'block', at: [x * 18.5, 0, z * 18.5], o: { w: 2.5, d: 2.5, h: 3.75 } },
  { p: 'band', at: [x * 18.5, 3.25, z * 18.5], o: { w: 2.5, d: 2.5, h: 0.5, out: 0.25, skin: 'accent' } },
  {
    p: 'war_searchlight',
    at: [x * 18.5, 3.75, z * 18.5],
    turn: z < 0 ? (x > 0 ? 3 : 5) : x > 0 ? 1 : 7,
    o: { r: 1.25, h: 1 },
  },
];
const recipe: Recipe = {
  v: 1,
  id: 'atomsilo',
  name: 'Sunflower in the lawn',
  w: 40,
  d: 40,
  paint: {
    wall: 'ivory',
    wall_alt: 'drill',
    accent: 'olive',
    awning: 'marigold',
    sign: 'sunflower',
    door: 'steel',
    metal: 'gunmetal',
    light: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 40, d: 40, of: 'grass' } },
    { p: 'war_sunflower', at: [0, 0, 0], o: { r: 15, h: 3.75, lid: 5 } },
    ...corner(1, 1),
    ...corner(1, -1),
    ...corner(-1, 1),
    ...corner(-1, -1),
    { p: 'low_wall', at: [0, 0.05, 18.5], o: { w: 32, h: 1.75 } },
    { p: 'low_wall', at: [18.5, 0.05, 0], turn: 2, o: { w: 32, h: 1.75 } },
    { p: 'low_wall', at: [-18.5, 0.05, 0], turn: 2, o: { w: 32, h: 1.75 } },
    { p: 'low_wall', at: [-8.5, 0.05, -18.5], o: { w: 17, h: 1.75 } },
    // The potting shed by the gate, where the guard is.
    { p: 'ground', at: [7.25, 0, -18], o: { w: 5.5, d: 4, of: 'paving', layer: 1 } },
    { p: 'block', at: [13.25, 0, -15.75], o: { w: 5.5, d: 5, h: 3.5 } },
    {
      p: 'hat_roof',
      at: [13.25, 3.5, -15.75],
      o: { w: 5.5, d: 5, rise: 2.25, eave: 0.35, thick: 0.3, courses: 2, skin: 'accent', edge: 'trim' },
    },
    { p: 'door', at: [12.25, 0.1, -18.25], o: { w: 1.25, h: 2.25 } },
    { p: 'window', at: [14.5, 1.1, -18.25], o: { w: 1.25, h: 1.25, frame: 'flat' } },
    { p: 'window', at: [16, 1.1, -15.75], turn: 6, o: { w: 1.25, h: 1.25, frame: 'flat' }, row: [2, 2.25] },
    {
      p: 'window',
      at: [13.25, 1.1, -13.25],
      turn: 4,
      o: { w: 1.25, h: 1.25, frame: 'flat' },
      row: [2, 2.25],
    },
    { p: 'war_boom', at: [4.5, 0.05, -18.75], o: { l: 5, stripes: 7, a: 'accent' } },
    { p: 'war_sentry', at: [2.25, 0.05, -16.5], o: { w: 1.75, h: 3.5, a: 'accent' } },
    { p: 'civ_flag', at: [-1, 0.05, -16.5], o: { h: 8, w: 2.5 } },
    // Roses round the rest of it, as in any garden.
    { p: 'topiary', at: [-14.5, 0.05, -14.5], o: { shape: 'ball', r: 1, h: 2.25 } },
    { p: 'topiary', at: [-14.5, 0.05, 14.5], o: { shape: 'cone', r: 1, h: 3 } },
    { p: 'topiary', at: [14.5, 0.05, 14.5], o: { shape: 'cone', r: 1, h: 3 } },
  ],
};
export default recipe;
