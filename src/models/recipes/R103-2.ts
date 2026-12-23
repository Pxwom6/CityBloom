import type { Recipe } from '../kit/recipe';

/** The archway court: old flats round a yard, reached through a great arch, with the washing strung across it. */
const recipe: Recipe = {
  v: 1,
  id: 'R103-2',
  name: 'Archway court',
  w: 24,
  d: 24,
  paint: {
    wall: 'brick',
    wall_alt: 'honey',
    roof: 'slate',
    accent: 'teal',
    door: 'teal',
    awning: 'red',
    sign: 'yellow',
    metal: 'gunmetal',
    wood: 'oak',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'paving' } },
    { p: 'ground', at: [0, 0, 4.5], o: { w: 8, d: 9, layer: 1 } },

    // The gatehouse over the arch.
    { p: 'flat_archway', at: [0, 0, -6], o: { w: 8, d: 7.5, h: 9.5, aw: 5.5, ah: 7.5, skin: 'wall_alt' } },
    { p: 'block', at: [0, 9.5, -6], o: { w: 8, d: 7.5, h: 6, skin: 'wall_alt' } },
    { p: 'flat_cornice', at: [0, 9.35, -9.75], o: { w: 8, h: 0.35, out: 0.2, style: 'line' } },
    {
      p: 'house_roof',
      at: [0, 15.5, -6],
      o: { w: 8, d: 7.5, rise: 3.5, eave: 0.35, verge: 0.4, courses: 3, ends: 'wall_alt' },
    },
    { p: 'clock', at: [0, 16.1, -9.75], o: { r: 0.9 } },
    { p: 'window', at: [0, 10.4, -9.75], o: { w: 1.75, h: 1.9, bars: 'cross' }, row: [3, 2.4] },
    { p: 'window', at: [0, 13.2, -9.75], o: { w: 1.75, h: 1.6, bars: 'cross' }, row: [3, 2.4] },
    { p: 'window', at: [0, 10.4, -2.25], turn: 4, o: { w: 1.75, h: 1.9, frame: 'thin' }, row: [2, 3] },

    // A range either side, running back round the yard.
    { p: 'block', at: [7.75, 0, 0], o: { w: 7.5, d: 18, h: 12.5 } },
    { p: 'block', at: [-7.75, 0, 0], o: { w: 7.5, d: 18, h: 12.5 } },
    {
      p: 'house_roof',
      at: [7.75, 12.5, 0],
      o: { w: 7.5, d: 18, rise: 2.75, eave: 0.25, verge: 0.3, courses: 3 },
    },
    {
      p: 'house_roof',
      at: [-7.75, 12.5, 0],
      o: { w: 7.5, d: 18, rise: 2.75, eave: 0.25, verge: 0.3, courses: 3 },
    },
    { p: 'panel', at: [0, 0, -9], o: { w: 7.5, h: 3.25, out: 0.1, skin: 'wall_alt' }, row: [2, 15.5] },
    { p: 'door', at: [0, 0.1, -9.1], o: { w: 1.5, h: 2.6, glass: 'over' }, row: [2, 11.5] },
    { p: 'window', at: [8.75, 0.8, -9.1], o: { w: 1.75, h: 1.75, bars: 'cross' }, row: [2, 2.6] },
    { p: 'window', at: [-8.75, 0.8, -9.1], o: { w: 1.75, h: 1.75, bars: 'cross' }, row: [2, 2.6] },
    { p: 'window', at: [7.75, 4, -9], o: { w: 1.5, h: 1.75 }, row: [3, 2.35], up: [3, 2.9] },
    { p: 'window', at: [-7.75, 4, -9], o: { w: 1.5, h: 1.75 }, row: [3, 2.35], up: [3, 2.9] },
    { p: 'flower_box', at: [0, 6.6, -9], o: { w: 1.75, flowers: 'awning' }, row: [2, 15.5] },
    { p: 'window', at: [0, 13.25, -9], o: { w: 1, h: 1.25, top: 'round', frame: 'thin' }, row: [2, 15.5] },

    // The sides, the back and the yard.
    {
      p: 'window',
      at: [11.5, 1, 0],
      turn: 6,
      o: { w: 1.5, h: 1.6, frame: 'flat' },
      row: [4, 4],
      up: [4, 2.9],
    },
    {
      p: 'window',
      at: [-11.5, 1, 0],
      turn: 2,
      o: { w: 1.5, h: 1.6, frame: 'flat' },
      row: [4, 4],
      up: [4, 2.9],
    },
    {
      p: 'window',
      at: [0, 1, 9],
      turn: 4,
      o: { w: 1.5, h: 1.6, frame: 'thin' },
      row: [2, 15.5],
      up: [4, 2.9],
    },
    { p: 'window', at: [4, 4, 3], turn: 2, o: { w: 1, h: 1.6, frame: 'flat' }, row: [3, 3.5], up: [3, 2.9] },
    { p: 'window', at: [-4, 4, 3], turn: 6, o: { w: 1, h: 1.6, frame: 'flat' }, row: [3, 3.5], up: [3, 2.9] },
    { p: 'chimney', at: [7.75, 14, 3], o: { w: 1, d: 1.5, h: 3, pots: 2, skin: 'wall' } },
    { p: 'chimney', at: [-7.75, 14, 3], o: { w: 1, d: 1.5, h: 3, pots: 2, skin: 'wall' } },
    { p: 'washing_line', at: [0, 4, 0], o: { w: 7.75, h: 2, n: 6 } },
    { p: 'tree_spot', at: [0, 0, 5] },
  ],
};
export default recipe;
