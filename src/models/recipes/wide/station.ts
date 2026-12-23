import type { Recipe, Use } from '../../kit/recipe';

/** The glass-arch station: a great arch of glass over the platform with a clock at each end of it, and glass wings either side. */
const wing = (s: 1 | -1): Use[] => [
  { p: 'block', at: [s * 22.5, 0, 2.5], o: { w: 17, d: 9, h: 6 } },
  { p: 'hip_roof', at: [s * 22.5, 6, 2.5], o: { w: 17, d: 9, rise: 3.25, eave: 0.6, courses: 1 } },
  {
    p: 'move_great_vault',
    at: [s * 21.5, 5.5, -6.4],
    turn: 2,
    o: { w: 6.5, d: 20, rise: 2.25, bays: 3, facets: 6, ends: 'none', under: true, rib: 0.35 },
  },
  { p: 'move_post', at: [s * 21.5, 1, -9.25], o: { w: 0.5, h: 4.75, skin: 'metal' }, row: [3, 8] },
  { p: 'door', at: [s * 22, 1, -2], o: { w: 2, h: 3.25, top: 'arch', leaves: 2 }, row: [3, 4.5] },
  {
    p: 'window',
    at: [s * 22.5, 1.75, 7],
    turn: 4,
    o: { w: 2.25, h: 3, top: 'arch', frame: 'flat' },
    row: [4, 4],
  },
  {
    p: 'window',
    at: [s * 31, 1.75, 2.5],
    turn: s > 0 ? 6 : 2,
    o: { w: 2.25, h: 3, top: 'arch', frame: 'flat' },
    row: [2, 4],
  },
  // A tower at each side of the way in from the town.
  { p: 'block', at: [s * 12.5, 0, 6.5], o: { w: 3.75, d: 3.75, h: 14 } },
  { p: 'band', at: [s * 12.5, 13, 6.5], o: { w: 3.75, d: 3.75, style: 'cornice', h: 0.75, out: 0.3 } },
  { p: 'hip_roof', at: [s * 12.5, 13.75, 6.5], o: { w: 3.75, d: 3.75, rise: 5, eave: 0.4, courses: 1 } },
  { p: 'civ_ball', at: [s * 12.5, 18.25, 6.5], o: { r: 0.5, sides: 6, skin: 'sign' } },
  { p: 'window', at: [s * 12.5, 8.5, 8.35], turn: 4, o: { w: 1.5, h: 3, top: 'arch', frame: 'flat' } },
];

const recipe: Recipe = {
  v: 1,
  id: 'station',
  name: 'Glass-arch station',
  w: 64,
  d: 20,
  paint: {
    wall: 'ivory',
    wall_alt: 'stone',
    roof: 'verdigris',
    accent: 'navy',
    awning: 'poppy',
    sign: 'sunflower',
    door: 'navy',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'move_field', at: [0, 0, 0], o: { w: 64, d: 20, of: 'paving' } },
    // The platform, along the rails.
    { p: 'move_field', at: [0, 0, -6], o: { w: 64, d: 8, of: 'paving', up: 1 } },
    { p: 'move_line', at: [0, 1, -9.5], o: { l: 64, w: 0.5, skin: 'sign' } },

    // The great hall: glass, on a wall of stone, a clock in the middle of each of its fans.
    { p: 'block', at: [0, 0, 2.5], o: { w: 22.5, d: 9, h: 6.5 } },
    {
      p: 'move_great_vault',
      at: [0, 6.5, -1.35],
      o: { w: 22, d: 16.5, rise: 9.5, bays: 4, facets: 8, rib: 0.6, under: true },
    },
    { p: 'move_post', at: [0, 1, -9], o: { w: 1.25, h: 5.75 }, row: [2, 21] },
    { p: 'civ_clock', at: [0, 9.25, -9.65], o: { r: 2.5 } },
    { p: 'civ_clock', at: [0, 9.25, 7], turn: 4, o: { r: 2.5 } },
    { p: 'move_arch_door', at: [0, 1, -2], o: { w: 5, h: 5, skin: 'door' } },
    {
      p: 'shopfront',
      at: [0, 1, -2],
      o: { w: 4.5, h: 3.5, panes: 2, door: 'middle', skin: 'trim' },
      row: [2, 14],
    },
    {
      p: 'move_arch_door',
      at: [0, 0.1, 7],
      turn: 4,
      o: { w: 4.25, h: 5.25, skin: 'door' },
      row: [3, 6],
    },
    ...wing(1),
    ...wing(-1),
    { p: 'civ_flag', at: [0, 16.75, -1.5], o: { h: 6, w: 2.5 } },
  ],
};
export default recipe;
