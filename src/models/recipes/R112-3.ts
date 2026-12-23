import type { Recipe } from '../kit/recipe';

/** The shutter palazzo: a calm square house of flats under a broad tiled hat, with green shutters at every window. */
const recipe: Recipe = {
  v: 1,
  id: 'R112-3',
  name: 'Shutter palazzo',
  w: 16,
  d: 16,
  paint: {
    wall: 'peach',
    wall_alt: 'cream',
    roof: 'terracotta',
    accent: 'pine',
    door: 'pine',
    awning: 'red',
    sign: 'yellow',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16 } },
    { p: 'ground', at: [0, 0, -6.5], o: { w: 3, d: 3, of: 'paving', layer: 1 } },
    { p: 'hedge', at: [0, 0, -7.25], o: { w: 5, d: 0.75, h: 0.75 }, row: [2, 9.75] },
    { p: 'topiary', at: [0, 0, -6], o: { shape: 'cone', r: 0.6, h: 2.25 }, row: [2, 4.5] },

    { p: 'block', at: [0, 0, 0.25], o: { w: 13, d: 10.5, h: 3.5, skin: 'wall_alt' } },
    { p: 'block', at: [0, 3.5, 0.25], o: { w: 13, d: 10.5, h: 7.75 } },
    { p: 'flat_cornice', at: [0, 3.35, -5], o: { w: 13, h: 0.35, out: 0.2, style: 'line' } },
    { p: 'hip_roof', at: [0, 11.25, 0.25], o: { w: 13, d: 10.5, rise: 3, eave: 1.25, courses: 3 } },
    // A look-out in the middle of the roof.
    { p: 'block', at: [0, 12.75, 0.25], o: { w: 3.5, d: 3.5, h: 2.25, skin: 'wall_alt' } },
    { p: 'hip_roof', at: [0, 15, 0.25], o: { w: 3.5, d: 3.5, rise: 1.25, eave: 0.5, courses: 1 } },
    { p: 'window', at: [0, 13.75, -1.5], o: { w: 0.75, h: 1, top: 'round', frame: 'thin' }, row: [3, 1.05] },

    { p: 'door', at: [0, 0.1, -5], o: { w: 2, h: 3, top: 'round', glass: 'light', leaves: 2 } },
    { p: 'window', at: [4, 0.7, -5], o: { w: 1.5, h: 2.25, top: 'round', bars: 'cross' }, row: [2, 2.75] },
    { p: 'window', at: [-4, 0.7, -5], o: { w: 1.5, h: 2.25, top: 'round', bars: 'cross' }, row: [2, 2.75] },
    {
      p: 'window',
      at: [4, 4.2, -5],
      o: { w: 1.5, h: 2.25, bars: 'rail', shutters: true },
      row: [2, 2.75],
      up: [2, 3.75],
    },
    {
      p: 'window',
      at: [-4, 4.2, -5],
      o: { w: 1.5, h: 2.25, bars: 'rail', shutters: true },
      row: [2, 2.75],
      up: [2, 3.75],
    },
    { p: 'flat_balcony', at: [0, 3.9, -5], o: { w: 3, out: 1.1, front: 'bars', doors: 'glass doors' } },
    { p: 'window', at: [0, 7.95, -5], o: { w: 1.5, h: 2.25, bars: 'rail', shutters: true } },

    {
      p: 'window',
      at: [6.5, 0.9, 0.25],
      turn: 6,
      o: { w: 1.5, h: 1.75, frame: 'thin' },
      row: [2, 4],
      up: [3, 3.5],
    },
    {
      p: 'window',
      at: [-6.5, 0.9, 0.25],
      turn: 2,
      o: { w: 1.5, h: 1.75, frame: 'thin' },
      row: [2, 4],
      up: [3, 3.5],
    },
    {
      p: 'window',
      at: [0, 0.9, 5.5],
      turn: 4,
      o: { w: 1.5, h: 1.75, frame: 'thin' },
      row: [4, 3],
      up: [3, 3.5],
    },
    { p: 'tree_spot', at: [-5, 0, 6.9] },
    { p: 'tree_spot', at: [5, 0, 6.9] },
  ],
};
export default recipe;
