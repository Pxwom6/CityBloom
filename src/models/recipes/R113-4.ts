import type { Recipe } from '../kit/recipe';

/** The stair-gable flats: brick under a gable that climbs in steps, its windows in pairs under pale heads. */
const recipe: Recipe = {
  v: 1,
  id: 'R113-4',
  name: 'Stair-gable flats',
  w: 8,
  d: 16,
  paint: {
    wall: 'brick',
    wall_alt: 'cream',
    roof: 'pine',
    accent: 'pine',
    door: 'teal',
    metal: 'gunmetal',
    awning: 'red',
    sign: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 16 } },
    { p: 'ground', at: [0, 0, -7], o: { w: 2, d: 2, of: 'paving', layer: 1 } },
    {
      p: 'planter',
      at: [0, 0, -6.7],
      o: { w: 1.75, d: 0.75, skin: 'trim', of: 'awning', tall: 0.5 },
      row: [2, 5.25],
    },

    // The front, as wide as the lot; the house behind it a little narrower, with light at the side.
    { p: 'block', at: [0, 0, -5.5], o: { w: 8, d: 1, h: 16.25 } },
    { p: 'block', at: [0, 0, 0], o: { w: 7.5, d: 10, h: 15.5 } },
    { p: 'panel', at: [0, 0, -6], o: { w: 8, h: 3.25, out: 0.1, skin: 'wall_alt' } },
    { p: 'flat_cornice', at: [0, 3.25, -6], o: { w: 8, h: 0.3, out: 0.25, style: 'line' } },
    { p: 'flat_step_gable', at: [0, 16.25, -5.65], o: { w: 8, h: 5.5, steps: 4, peak: 2, d: 0.7 } },
    {
      p: 'house_roof',
      at: [0, 15.5, 0],
      o: { w: 7.25, d: 10, rise: 4.25, eave: 0, verge: 0, courses: 3, edge: 'roof' },
    },
    { p: 'flat_stack', at: [2, 16.5, 2.5], turn: 2, o: { w: 1.75, h: 4, pots: 3, skin: 'wall' } },

    // Pairs of windows, each pair under one pale head.
    { p: 'stairs', at: [0, 0, -6], o: { w: 2, n: 2, rise: 0.5 } },
    { p: 'door', at: [0, 0.4, -6.1], o: { w: 1.5, h: 2.5, glass: 'over' } },
    { p: 'window', at: [0, 0.85, -6.1], o: { w: 1.5, h: 1.75, bars: 'cross' }, row: [2, 4.75] },
    { p: 'window', at: [2.25, 3.95, -6], o: { w: 1.25, h: 2, bars: 'rail' }, row: [2, 1.4], up: [4, 3] },
    { p: 'window', at: [-2.25, 3.95, -6], o: { w: 1.25, h: 2, bars: 'rail' }, row: [2, 1.4], up: [4, 3] },
    {
      p: 'panel',
      at: [0, 5.95, -6],
      o: { w: 3, h: 0.25, out: 0.15, skin: 'trim' },
      row: [2, 4.5],
      up: [4, 3],
    },
    { p: 'window', at: [0, 16.35, -6], o: { w: 1.25, h: 2, top: 'round', bars: 'rail' }, row: [2, 1.6] },
    { p: 'round_window', at: [0, 19.6, -6], o: { r: 0.6 } },

    // The back and the sides.
    { p: 'door', at: [2, 0.1, 5], turn: 4, o: { w: 1.25, h: 2.25, glass: 'light' } },
    { p: 'window', at: [-1.2, 0.9, 5], turn: 4, o: { w: 1, h: 1.5, frame: 'thin' }, row: [2, 2.4] },
    { p: 'window', at: [0, 3.95, 5], turn: 4, o: { w: 1, h: 1.5, frame: 'thin' }, row: [3, 2.4], up: [4, 3] },
    {
      p: 'window',
      at: [-3.75, 3.95, 0],
      turn: 2,
      o: { w: 1, h: 1.5, frame: 'thin' },
      row: [2, 4],
      up: [4, 3],
    },
    { p: 'window', at: [3.75, 6.95, 0.5], turn: 6, o: { w: 1, h: 1.5, frame: 'thin' }, up: [3, 3] },
    { p: 'tree_spot', at: [-2, 0, 6.6] },
  ],
};
export default recipe;
