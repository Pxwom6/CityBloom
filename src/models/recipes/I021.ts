import type { Recipe } from '../kit/recipe';

/**
 * The spectacles lab: the building wears its own work, two round lenses across the front that shine at night, and arms
 * back along its sides.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I021',
  name: 'Spectacles lab',
  w: 16,
  d: 16,
  paint: {
    wall: 'white',
    wall_alt: 'lagoon',
    roof: 'slate',
    accent: 'plum',
    awning: 'red',
    sign: 'yellow',
    door: 'navy',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16 } },
    { p: 'ground', at: [0, 0, -6.25], o: { w: 4, d: 3, of: 'paving', layer: 1 } },
    {
      p: 'block',
      at: [0, 0, 1.25],
      o: { w: 13.5, d: 11.5, h: 8, corner: 'round', which: 'back', r: 2, top: 'grass' },
    },
    {
      p: 'band',
      at: [0, 7.6, 1.25],
      o: { w: 13.5, d: 11.5, corner: 'round', which: 'back', r: 2, style: 'line', h: 0.7, out: 0.2 },
    },
    { p: 'work_spectacles', at: [0, 1.6, -4.5], o: { w: 13.5, r: 2.75, arm: 8.5, out: 0.7 } },
    { p: 'door', at: [0, 0.05, -4.5], o: { w: 1.75, h: 2.75, glass: 'full' } },
    { p: 'ribbon', at: [6.75, 1.25, 0.75], turn: 6, o: { w: 8, h: 1.75, runs: 3, frame: 'thin' } },
    { p: 'ribbon', at: [-6.75, 1.25, 0.75], turn: 2, o: { w: 8, h: 1.75, runs: 3, frame: 'thin' } },
    { p: 'ribbon', at: [0, 5, 7], turn: 4, o: { w: 8, h: 1.75, runs: 3, frame: 'thin' } },
    { p: 'roll_door', at: [-2, 0.05, 7], turn: 4, o: { w: 3, h: 3, ribs: 4 } },
    { p: 'solar_panel', at: [0, 8.1, 0], o: { w: 9, d: 2.25 } },
    { p: 'solar_panel', at: [0, 8.1, 3.5], o: { w: 9, d: 2.25 } },
    { p: 'hedge', at: [5, 0, -6.75], o: { w: 5, d: 1, h: 0.75 } },
    { p: 'hedge', at: [-5, 0, -6.75], o: { w: 5, d: 1, h: 0.75 } },
  ],
};
export default recipe;
