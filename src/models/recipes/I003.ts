import type { Recipe } from '../kit/recipe';

/**
 * The match works: a box of matches the size of a hall, its tray pushed out toward the road, and one burnt match for a
 * chimney.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I003',
  name: 'Match works',
  w: 24,
  d: 24,
  paint: {
    wall: 'honey',
    wall_alt: 'white',
    roof: 'slate',
    accent: 'tomato',
    awning: 'blue',
    sign: 'yellow',
    door: 'navy',
    metal: 'coal',
    wood: 'larch',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'asphalt' } },
    { p: 'work_matchbox', at: [-3.5, 0, 3.5], o: { w: 14, l: 14, h: 6, out: 6.5, n: 6 } },
    { p: 'ribbon', at: [-10.6, 2, 3.5], turn: 2, o: { w: 11, h: 2, runs: 4 } },
    {
      p: 'roll_door',
      at: [-6, 0.05, 10.5],
      turn: 4,
      o: { w: 4, h: 3.75, ribs: 5, role: 'trim' },
      row: [2, 5],
    },
    { p: 'sign', at: [-3.5, 1, -10], o: { w: 8, h: 1.5, edge: 'metal' } },
    // The office.
    { p: 'block', at: [7.5, 0, 1.5], o: { w: 7.5, d: 12, h: 4.5 } },
    { p: 'band', at: [7.5, 0, 1.5], o: { w: 7.5, d: 12, style: 'plinth', h: 0.75, skin: 'trim' } },
    { p: 'fac_shed_roof', at: [7.5, 4.5, 1.5], o: { w: 7.5, d: 12, rise: 2.5, seams: 4 } },
    { p: 'door', at: [9.25, 0.05, -4.5], o: { w: 1.75, h: 2.75 } },
    { p: 'window', at: [6.25, 1, -4.5], o: { w: 2.25, h: 2, bars: 'cross' } },
    { p: 'round_window', at: [7.5, 5.25, -4.5], o: { r: 0.6 } },
    { p: 'window', at: [11.25, 1, 1.5], turn: 6, o: { w: 2, h: 2, bars: 'cross' }, row: [3, 3.6] },
    { p: 'door', at: [7.5, 0.05, 7.5], turn: 4, o: { w: 1.5, h: 2.5, glass: 'none' } },
    { p: 'work_giant_match', at: [7.5, 0, 9.75], o: { h: 15, r: 0.65 } },
    { p: 'fac_log_pile', at: [8, 0, -9], o: { n: 4, tiers: 3, r: 0.6, l: 3.5 } },
  ],
};
export default recipe;
