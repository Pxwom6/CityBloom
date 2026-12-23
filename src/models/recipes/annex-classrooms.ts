import type { Recipe } from '../kit/recipe';

/** Extra classrooms: big windows, blue doors, and a roof like the school's own. */
const recipe: Recipe = {
  v: 1,
  id: 'annex-classrooms',
  name: 'Extra classrooms',
  w: 9,
  d: 8,
  paint: { wall: 'lemon', roof: 'poppy', accent: 'teal', awning: 'red', sign: 'sunflower', door: 'blue' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 9, d: 8, of: 'grass' } },
    { p: 'block', at: [0, 0, 0.5], o: { w: 8, d: 6, h: 3.75 } },
    { p: 'band', at: [0, 0, 0.5], o: { w: 8, d: 6, style: 'plinth', h: 0.6, out: 0.15 } },
    {
      p: 'fac_shed_roof',
      at: [0, 3.75, 0.4],
      turn: 2,
      o: { w: 6, d: 8, rise: 1.75, eave: 0.4, verge: 0.15, seams: 0, ends: 'wall', thick: 0.3 },
    },
    { p: 'window', at: [0, 1, -2.5], o: { w: 2.25, h: 2, frame: 'flat', bars: 'cross' }, row: [2, 5] },
    { p: 'door', at: [0, 0.1, -2.5], o: { w: 1.5, h: 2.75, glass: 'light' } },
    {
      p: 'window',
      at: [4, 1, 0.5],
      turn: 6,
      o: { w: 2, h: 2, frame: 'flat', bars: 'cross' },
      row: [2, 2.75],
    },
    {
      p: 'window',
      at: [-4, 1, 0.5],
      turn: 2,
      o: { w: 2, h: 2, frame: 'flat', bars: 'cross' },
      row: [2, 2.75],
    },
    { p: 'window', at: [0, 1, 3.5], turn: 4, o: { w: 2, h: 2, frame: 'flat', bars: 'cross' }, row: [3, 2.5] },
  ],
};
export default recipe;
