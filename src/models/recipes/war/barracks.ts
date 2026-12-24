import type { Recipe, Use } from '../../kit/recipe';

/** The tin-soldier fort: two great tin soldiers at the gate of a toy fort, its parade ground in the middle. */
const wing = (s: 1 | -1): Use[] => [
  { p: 'block', at: [s * 15, 0, 0.5], o: { w: 7.5, d: 19, h: 6 } },
  {
    p: 'band',
    at: [s * 15, 0, 0.5],
    o: { w: 7.5, d: 19, style: 'plinth', h: 0.75, out: 0.15, skin: 'wall_alt' },
  },
  {
    p: 'fac_shed_roof',
    at: [s * 15, 6, 0.5],
    o: {
      w: 7.5,
      d: 19,
      rise: 3,
      eave: 0.45,
      verge: 0.3,
      skin: 'accent',
      ends: 'wall',
      edge: 'trim',
      seams: 0,
    },
  },
  {
    p: 'window',
    at: [s * 11.25, 1.1, 0.5],
    turn: s > 0 ? 2 : 6,
    o: { w: 1.25, h: 1.5, frame: 'flat' },
    row: [5, 3.5],
    up: [2, 2.4],
  },
  {
    p: 'window',
    at: [s * 18.75, 1.1, 0.5],
    turn: s > 0 ? 6 : 2,
    o: { w: 1.25, h: 1.5, frame: 'flat' },
    row: [5, 3.5],
    up: [2, 2.4],
  },
  // The corner tower by the road, and the wall to the gate.
  { p: 'turret', at: [s * 17, 0, -12.75], o: { r: 2.5, h: 8, skin: 'wall' } },
  { p: 'turret_band', at: [s * 17, 7.25, -12.75], o: { r: 2.5, h: 0.75, out: 0.3 } },
  {
    p: 'cone_roof',
    at: [s * 17, 8, -12.75],
    o: { r: 2.5, rise: 3.5, courses: 1, skin: 'accent', finial: 'sign' },
  },
  { p: 'window', at: [s * 17, 3.75, -15.25], o: { w: 1, h: 1.75, frame: 'flat', top: 'arch' } },
  { p: 'block', at: [s * 14, 0, -13], o: { w: 2.5, d: 1.5, h: 2.75, skin: 'wall_alt' } },
  {
    p: 'block',
    at: [s * 13.75, 2.75, -13],
    o: { w: 1, d: 1.5, h: 0.75, skin: 'wall_alt' },
    row: [2, 1.5],
  },
  { p: 'war_soldier', at: [s * 10.25, 0.05, -13.25], o: { h: 12 } },
];

const recipe: Recipe = {
  v: 1,
  id: 'barracks',
  name: 'Tin-soldier fort',
  w: 40,
  d: 32,
  paint: {
    wall: 'ivory',
    wall_alt: 'drill',
    accent: 'olive',
    awning: 'red',
    sign: 'sunflower',
    door: 'tomato',
    metal: 'coal',
    wood: 'waffle',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 40, d: 32, of: 'paving' } },
    ...wing(1),
    ...wing(-1),
    // The hall across the back, with teeth along its top.
    { p: 'block', at: [0, 0, 12.75], o: { w: 13, d: 5.5, h: 7.25 } },
    { p: 'block', at: [0, 0, 12.75], o: { w: 12, d: 5.5, h: 7.25 }, row: [2, 25] },
    { p: 'band', at: [0, 6.6, 12.75], o: { w: 18.5, d: 5.5, h: 0.65, out: 0.25 }, row: [2, 18.5] },
    { p: 'block', at: [0, 7.25, 10.5], o: { w: 1.75, d: 1, h: 1 }, row: [10, 3.75] },
    { p: 'block', at: [0, 7.25, 15], o: { w: 1.75, d: 1, h: 1 }, row: [10, 3.75] },
    { p: 'door', at: [0, 0.1, 10], o: { w: 2.5, h: 3, leaves: 2, top: 'arch' } },
    { p: 'civ_badge', at: [0, 4.75, 10], o: { shape: 'star', s: 2.25, out: 0.3, skin: 'sign' } },
    { p: 'window', at: [6, 1.75, 10], o: { w: 1.25, h: 2, frame: 'flat', top: 'arch' }, row: [2, 4] },
    { p: 'window', at: [-6, 1.75, 10], o: { w: 1.25, h: 2, frame: 'flat', top: 'arch' }, row: [2, 4] },
    { p: 'window', at: [0, 2.75, 15.5], turn: 4, o: { w: 1.5, h: 2, frame: 'flat' }, row: [9, 3.75] },
    { p: 'civ_flag', at: [0, 7.25, 12.75], o: { h: 7, w: 3 } },
  ],
};
export default recipe;
