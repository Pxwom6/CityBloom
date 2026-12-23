import type { Recipe } from '../kit/recipe';

/** The birdcage flats: a pale stone block with an aviary on its roof, trees inside its bars and a bird on the swing. */
const recipe: Recipe = {
  v: 1,
  id: 'R122-2',
  name: 'Birdcage flats',
  w: 16,
  d: 16,
  paint: {
    wall: 'ivory',
    wall_alt: 'white',
    accent: 'sunflower',
    roof: 'verdigris',
    door: 'pine',
    awning: 'blue',
    sign: 'yellow',
    metal: 'verdigris',
    trim: 'snow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16 } },
    { p: 'ground', at: [0, 0, -6.5], o: { w: 4, d: 3, of: 'paving', layer: 1 } },
    { p: 'hedge', at: [0, 0, -7.25], o: { w: 4, d: 0.75, h: 0.75 }, row: [2, 11.25] },
    { p: 'block', at: [0, 0, 0.25], o: { w: 15, d: 10.5, h: 3.5, skin: 'wall_alt' } },
    { p: 'block', at: [0, 3.5, 0.25], o: { w: 14.5, d: 10, h: 6.5, top: 'grass' } },
    { p: 'flat_cornice', at: [0, 9.4, -4.75], o: { w: 14.5, h: 0.75, out: 0.5 } },
    { p: 'flat_rim', at: [0, 10, 0.25], o: { w: 14.5, d: 10, h: 0.75 } },

    // The aviary, and orange trees outside it.
    { p: 'again_birdcage', at: [0, 10, 0.25], o: { r: 4.5, h: 9.5, n: 8 } },
    {
      p: 'flat_tree',
      at: [0, 10, 2.25],
      o: { shape: 'round', r: 1.25, h: 2.75, tub: 'accent' },
      row: [2, 4],
    },
    {
      p: 'flat_tree',
      at: [0, 10, -3.25],
      o: { shape: 'round', r: 0.75, h: 1.75, tub: 'accent' },
      row: [2, 11.5],
    },

    { p: 'door', at: [0, 0.1, -5], o: { w: 2, h: 3, top: 'round', glass: 'light', leaves: 2 } },
    { p: 'window', at: [0, 0.6, -5], o: { w: 1.75, h: 2.4, top: 'round', bars: 'middle' }, row: [2, 6.2] },
    { p: 'window', at: [0, 0.6, -5], o: { w: 1.75, h: 2.4, top: 'round', bars: 'middle' }, row: [2, 12] },
    { p: 'window', at: [0, 3.85, -4.75], o: { w: 1.5, h: 2.4, bars: 'middle' }, row: [5, 2.8] },
    { p: 'window', at: [0, 7.1, -4.75], o: { w: 1.5, h: 1.6 }, row: [5, 2.8] },
    { p: 'window', at: [7.5, 1, 0.25], turn: 6, o: { w: 1, h: 1.75, frame: 'flat' }, row: [2, 4] },
    {
      p: 'window',
      at: [7.25, 4.1, 0.25],
      turn: 6,
      o: { w: 1, h: 1.75, frame: 'flat' },
      row: [2, 4],
      up: [2, 3.1],
    },
    {
      p: 'window',
      at: [-7.25, 4.1, 0.25],
      turn: 2,
      o: { w: 1, h: 1.75, frame: 'flat' },
      row: [2, 4],
      up: [2, 3.1],
    },
    { p: 'window', at: [-7.5, 1, 0.25], turn: 2, o: { w: 1, h: 1.75, frame: 'flat' }, row: [2, 4] },
    {
      p: 'window',
      at: [0, 4.1, 5.25],
      turn: 4,
      o: { w: 1.5, h: 1.75, frame: 'thin' },
      row: [4, 3.4],
      up: [2, 3.1],
    },
    { p: 'window', at: [0, 0.9, 5.5], turn: 4, o: { w: 1.5, h: 1.75, frame: 'thin' }, row: [4, 3.4] },
    { p: 'tree_spot', at: [-5, 0, 6.9] },
  ],
};
export default recipe;
