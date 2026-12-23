import type { Recipe } from '../kit/recipe';

/** The lecture hall: tall arched windows under a round copper-green roof, like the library's own. */
const recipe: Recipe = {
  v: 1,
  id: 'annex-lectureHall',
  name: 'Lecture hall',
  w: 9,
  d: 8,
  paint: {
    wall: 'oat',
    wall_alt: 'ivory',
    roof: 'verdigris',
    accent: 'verdigris',
    sign: 'sunflower',
    door: 'navy',
    metal: 'verdigris',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 9, d: 8, of: 'grass' } },
    { p: 'block', at: [0, 0, 0.5], o: { w: 8, d: 6, h: 4.5 } },
    { p: 'band', at: [0, 0, 0.5], o: { w: 8, d: 6, style: 'plinth', h: 0.75, out: 0.15 } },
    {
      p: 'fac_shed_roof',
      at: [0, 4.5, 0.5],
      o: {
        shape: 'arch',
        w: 8,
        d: 6,
        rise: 2.25,
        eave: 0.3,
        verge: 0.2,
        seams: 0,
        ends: 'wall',
        thick: 0.35,
      },
    },
    { p: 'round_window', at: [0, 4.75, -2.5], o: { r: 0.75, bars: 'cross' } },
    { p: 'door', at: [0, 0.1, -2.5], o: { w: 2, h: 3, top: 'round', glass: 'light', leaves: 2 } },
    { p: 'window', at: [0, 1.25, -2.5], o: { w: 1.25, h: 2.75, frame: 'flat', top: 'arch' }, row: [2, 5] },
    {
      p: 'window',
      at: [4, 1.25, 0.5],
      turn: 6,
      o: { w: 1.25, h: 2.75, frame: 'flat', top: 'arch' },
      row: [3, 1.9],
    },
    {
      p: 'window',
      at: [-4, 1.25, 0.5],
      turn: 2,
      o: { w: 1.25, h: 2.75, frame: 'flat', top: 'arch' },
      row: [3, 1.9],
    },
    {
      p: 'window',
      at: [0, 1.25, 3.5],
      turn: 4,
      o: { w: 1.25, h: 2.75, frame: 'flat', top: 'arch' },
      row: [4, 1.9],
    },
  ],
};
export default recipe;
