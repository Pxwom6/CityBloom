import type { Recipe } from '../kit/recipe';

/** The mansard flats: three tall shuttered windows a floor behind iron rails, under a steep hat with round-headed dormers. */
const recipe: Recipe = {
  v: 1,
  id: 'R113-3',
  name: 'Mansard flats',
  w: 8,
  d: 16,
  paint: {
    wall: 'cream',
    wall_alt: 'peach',
    roof: 'slate',
    accent: 'teal',
    door: 'teal',
    metal: 'coal',
    awning: 'red',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 16 } },
    { p: 'ground', at: [0, 0, -7], o: { w: 8, d: 2, of: 'paving', layer: 1 } },

    // A stone ground floor, four storeys, the hat.
    { p: 'block', at: [0, 0, -2.75], o: { w: 8, d: 6.5, h: 3.5, skin: 'trim' } },
    { p: 'block', at: [0, 3.5, -5.5], o: { w: 8, d: 1, h: 12 } },
    { p: 'block', at: [0, 3.5, -2.25], o: { w: 7.5, d: 5.5, h: 12 } },
    { p: 'flat_cornice', at: [0, 3.3, -6], o: { w: 8, h: 0.35, out: 0.3, style: 'shelf' } },
    { p: 'flat_cornice', at: [0, 15, -6], o: { w: 8, h: 0.75, out: 0.6, blocks: 4 } },
    {
      p: 'flat_mansard',
      at: [0, 15.5, -2.75],
      o: { w: 8, d: 6.5, rise: 3.5, lean: 1.25, eave: 0.2, courses: 3 },
    },
    {
      p: 'dormer',
      at: [0, 16.15, -5.95],
      o: { w: 1.75, h: 1.75, d: 1.5, top: 'round', skin: 'trim' },
      row: [3, 2.5],
    },
    { p: 'flat_stack', at: [3.45, 15.5, -1.5], turn: 2, o: { w: 2.5, h: 5.25, pots: 3, skin: 'wall' } },
    { p: 'flat_stack', at: [-3.45, 15.5, -1.5], turn: 2, o: { w: 2.5, h: 5.25, pots: 3, skin: 'wall' } },

    // Arches below, tall windows above.
    { p: 'door', at: [0, 0.1, -6], o: { w: 1.75, h: 2.9, top: 'round', glass: 'light', leaves: 2 } },
    { p: 'window', at: [0, 0.6, -6], o: { w: 1.75, h: 2.4, top: 'round', bars: 'middle' }, row: [2, 5] },
    {
      p: 'window',
      at: [0, 3.9, -6],
      o: { w: 1.25, h: 2.25, frame: 'thin', bars: 'middle' },
      row: [3, 2.5],
      up: [3, 3],
    },
    // In the paint the game changes from house to house, so a street of them never matches.
    {
      p: 'flat_shutters',
      at: [0, 3.9, -6],
      o: { w: 1.25, h: 2.25, skin: 'awning' },
      row: [3, 2.5],
      up: [3, 3],
    },
    { p: 'window', at: [0, 12.9, -6], o: { w: 1.25, h: 2, bars: 'middle' }, row: [3, 2.5] },
    {
      p: 'flat_balcony',
      at: [0, 3.65, -6],
      o: { w: 7.5, out: 0.75, front: 'bars', gap: 0.85, doors: 'nothing' },
    },
    {
      p: 'flat_balcony',
      at: [0, 12.65, -6],
      o: { w: 7.5, out: 0.75, front: 'bars', gap: 0.85, doors: 'nothing' },
    },

    // The wing behind.
    { p: 'block', at: [0, 0, 2.5], o: { w: 5.5, d: 4, h: 10, top: 'grass' } },
    { p: 'flat_rim', at: [0, 10, 2.5], o: { w: 5.5, d: 4, h: 0.75, sides: 'all but the front' } },
    {
      p: 'window',
      at: [0, 1.1, 4.5],
      turn: 4,
      o: { w: 1, h: 1.5, frame: 'thin' },
      row: [2, 2.5],
      up: [3, 3],
    },
    { p: 'window', at: [2.75, 4.1, 2.5], turn: 6, o: { w: 1, h: 1.5, frame: 'thin' }, up: [2, 3] },
    { p: 'window', at: [-2.75, 4.1, 2.5], turn: 2, o: { w: 1, h: 1.5, frame: 'thin' }, up: [2, 3] },
    {
      p: 'window',
      at: [0, 10.1, 0.5],
      turn: 4,
      o: { w: 1, h: 1.5, frame: 'thin' },
      row: [3, 2.25],
      up: [2, 3],
    },
    { p: 'window', at: [3.75, 4.1, -2.5], turn: 6, o: { w: 1, h: 1.6, frame: 'flat' }, up: [4, 3] },
    { p: 'window', at: [-3.75, 4.1, -2.5], turn: 2, o: { w: 1, h: 1.6, frame: 'flat' }, up: [4, 3] },
    { p: 'hedge', at: [0, 0, 7.6], o: { w: 7.5, d: 0.5, h: 1 } },
    { p: 'tree_spot', at: [-2, 0, 6] },
  ],
};
export default recipe;
