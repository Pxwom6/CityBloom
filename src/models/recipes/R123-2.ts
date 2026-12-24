import type { Recipe } from '../kit/recipe';

/** The Venetian flats: a pink palace front with windows like lace, a water gate, and a crest of pointed stones. */
const recipe: Recipe = {
  v: 1,
  id: 'R123-2',
  name: 'Venetian flats',
  w: 8,
  d: 16,
  paint: {
    wall: 'rose',
    wall_alt: 'ivory',
    accent: 'verdigris',
    door: 'pine',
    wood: 'walnut',
    awning: 'red',
    sign: 'yellow',
    roof: 'terracotta',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 16, of: 'paving' } },
    { p: 'ground', at: [0, 0, 6.25], o: { w: 7.5, d: 3, layer: 1 } },
    { p: 'ground', at: [0, 0, 6.25], o: { w: 3.5, d: 1.5, of: 'water', layer: 2 } },

    { p: 'block', at: [0, 0, -2.75], o: { w: 8, d: 6.5, h: 3.75, skin: 'wall_alt' } },
    { p: 'block', at: [0, 3.75, -5.5], o: { w: 8, d: 1, h: 14.75 } },
    { p: 'block', at: [0, 3.75, -2.25], o: { w: 7.5, d: 5.5, h: 14.75, top: 'paving' } },
    { p: 'block', at: [0, 0, 2.5], o: { w: 5.75, d: 4, h: 9.5, top: 'paving' } },
    { p: 'flat_cornice', at: [0, 3.5, -6], o: { w: 8, h: 0.4, out: 0.3, style: 'shelf' } },
    { p: 'flat_cornice', at: [0, 18, -6], o: { w: 8, h: 0.75, out: 0.5, blocks: 5 } },
    { p: 'flat_rim', at: [0, 18.5, -2.25], o: { w: 7.5, d: 5.5, h: 0.5 } },
    { p: 'flat_crest', at: [0, 18.75, -5.85], o: { w: 7.75, n: 7, h: 1.5 } },

    // The water gate and its steps.
    { p: 'stairs', at: [0, 0, -6], o: { w: 4, n: 3, rise: 0.5, tread: 0.4, skin: 'trim' } },
    { p: 'door', at: [0, 0.4, -6], o: { w: 2, h: 2.9, top: 'round', glass: 'light', leaves: 2 } },
    { p: 'window', at: [0, 0.9, -6], o: { w: 1.25, h: 2.25, top: 'round', bars: 'grid' }, row: [2, 5.25] },
    { p: 'topiary', at: [0, 0, -7.2], o: { shape: 'ball', r: 0.5, h: 1.5 }, row: [2, 6] },

    // Lace: five lights in the middle of two grand floors, three above, single ones at the sides.
    { p: 'flat_lancets', at: [0, 4.35, -6], o: { n: 4, w: 0.95, h: 2.6 } },
    {
      p: 'flat_balcony',
      at: [0, 3.9, -6],
      o: { w: 5.25, out: 0.9, front: 'panel', skin: 'trim', doors: 'nothing' },
    },
    { p: 'flat_lancets', at: [0, 7.6, -6], o: { n: 4, w: 0.95, h: 2.5 } },
    { p: 'flat_lancets', at: [0, 10.9, -6], o: { n: 3, w: 0.95, h: 2.25 } },
    {
      p: 'flat_balcony',
      at: [0, 10.3, -6],
      o: { w: 4, out: 0.75, front: 'panel', skin: 'trim', doors: 'nothing' },
    },
    { p: 'flat_lancets', at: [0, 14.35, -6], o: { n: 3, w: 0.95, h: 2.25 } },
    { p: 'flat_lancets', at: [3.2, 4.35, -6], o: { n: 1, w: 0.9, h: 2.4 }, up: [4, 3.3] },
    { p: 'flat_lancets', at: [-3.2, 4.35, -6], o: { n: 1, w: 0.9, h: 2.4 }, up: [4, 3.3] },

    {
      p: 'window',
      at: [0, 1.2, 4.5],
      turn: 4,
      o: { w: 1, h: 1.75, frame: 'thin' },
      row: [2, 2.75],
      up: [3, 3],
    },
    { p: 'window', at: [2.9, 4.2, 2.5], turn: 6, o: { w: 1, h: 1.75, frame: 'thin' }, up: [2, 3] },
    { p: 'window', at: [-2.9, 4.2, 2.5], turn: 2, o: { w: 1, h: 1.75, frame: 'thin' }, up: [2, 3] },
    {
      p: 'window',
      at: [0, 11.1, 0.5],
      turn: 4,
      o: { w: 1, h: 1.75, frame: 'thin' },
      row: [3, 2.25],
      up: [2, 3.3],
    },
    { p: 'window', at: [-3.75, 4.5, -2.25], turn: 2, o: { w: 1, h: 1.75, frame: 'thin' }, up: [4, 3.3] },
    { p: 'window', at: [3.75, 4.5, -2.25], turn: 6, o: { w: 1, h: 1.75, frame: 'thin' }, up: [4, 3.3] },
    { p: 'flat_rim', at: [0, 9.5, 2.5], o: { w: 5.75, d: 4, h: 0.75, sides: 'all but the front' } },
    { p: 'flat_pergola', at: [0, 9.6, 2.75], o: { w: 4, d: 2.5, h: 2.25, skin: 'trim', slats: 4 } },
  ],
};
export default recipe;
