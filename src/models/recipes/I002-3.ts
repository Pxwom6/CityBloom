import type { Recipe } from '../kit/recipe';

/**
 * The coffee roaster: a box mill as big as a house, beans in its bowl, a handle to grind them, and the drawer at its
 * foot pulled out full.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I002-3',
  name: 'Coffee roaster',
  w: 16,
  d: 16,
  paint: {
    wall: 'lagoon',
    wall_alt: 'ivory',
    roof: 'terracotta',
    accent: 'tomato',
    awning: 'red',
    sign: 'yellow',
    door: 'navy',
    metal: 'steel',
    wood: 'cocoa',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'asphalt' } },
    // The mill.
    { p: 'block', at: [-2.75, 0, -0.5], o: { w: 8.5, d: 8.5, h: 6, top: 'wood' } },
    {
      p: 'band',
      at: [-2.75, 0, -0.5],
      o: { w: 8.5, d: 8.5, style: 'plinth', h: 0.75, out: 0.35, skin: 'wood' },
    },
    {
      p: 'band',
      at: [-2.75, 5.25, -0.5],
      o: { w: 8.5, d: 8.5, style: 'cornice', h: 0.8, out: 0.5, skin: 'wood' },
    },
    { p: 'work_mill_top', at: [-2.75, 6, -0.5], o: { w: 7.5 } },
    {
      p: 'flat_drawer',
      at: [-2.75, 1, -4.75],
      o: { w: 5, h: 2.25, out: 1.75, knobs: 1, panes: 0, skin: 'wall' },
    },
    { p: 'heap', at: [-2.75, 2.35, -5.6], o: { w: 4, d: 1.25, h: 1.1, skin: 'wood' } },
    {
      p: 'window',
      at: [-7, 1.75, -0.5],
      turn: 2,
      o: { w: 1.75, h: 2.25, top: 'arch', bars: 'cross' },
      row: [2, 3.75],
    },
    { p: 'window', at: [-2.75, 1.75, 3.75], turn: 4, o: { w: 1.75, h: 2.25 }, row: [2, 3.75] },
    // The roasting room.
    { p: 'block', at: [4.5, 0, 1.25], o: { w: 6, d: 9.5, h: 3.5, skin: 'wall_alt' } },
    { p: 'fac_shed_roof', at: [4.5, 3.5, 1.25], o: { w: 6, d: 9.5, rise: 2, seams: 3, ends: 'wall_alt' } },
    { p: 'fac_flue', at: [5.75, 0, 3.75], o: { r: 0.65, h: 10.5, skin: 'metal' } },
    { p: 'door', at: [3.25, 0.05, -3.5], o: { w: 1.5, h: 2.5 } },
    { p: 'window', at: [5.75, 1, -3.5], o: { w: 1.75, h: 1.5, bars: 'cross' } },
    { p: 'window', at: [7.5, 1, 1.25], turn: 6, o: { w: 1.75, h: 1.5, bars: 'cross' }, row: [2, 4] },
    { p: 'roll_door', at: [4.5, 0.05, 6], turn: 4, o: { w: 3, h: 2.75, ribs: 4 } },
    { p: 'crates', at: [5, 0, -6.25], o: { n: 3, size: 1, skin: 'accent' } },
  ],
};
export default recipe;
