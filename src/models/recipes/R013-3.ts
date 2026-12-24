import type { Recipe } from '../kit/recipe';

/** The mountain chalet: a broad low roof reaching out past timber walls, and a balcony full of flowers. */
const recipe: Recipe = {
  v: 1,
  id: 'R013-3',
  name: 'Mountain chalet',
  w: 8,
  d: 16,
  paint: {
    wall: 'honey',
    wall_alt: 'cream',
    roof: 'slate',
    accent: 'pine',
    door: 'tomato',
    wood: 'larch',
    awning: 'red',
    sign: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 16 } },
    { p: 'ground', at: [0, 0, -5.4], o: { w: 1.5, d: 5.25, of: 'paving', layer: 1 } },
    { p: 'hedge', at: [2.6, 0, -7.55], o: { w: 2.5, d: 0.75, h: 0.75 } },
    { p: 'hedge', at: [-2.6, 0, -7.55], o: { w: 2.5, d: 0.75, h: 0.75 } },

    // Plaster below, timber above, and the roof reaching out over both.
    { p: 'block', at: [0, 0, 1], o: { w: 5.75, d: 7.25, h: 2.75 } },
    { p: 'block', at: [0, 2.75, 1], o: { w: 5.75, d: 7.25, h: 2.5, skin: 'wood' } },
    {
      p: 'house_roof',
      at: [0, 5.25, 1],
      o: { w: 5.75, d: 7.25, rise: 2, eave: 0.8, verge: 1.1, thick: 0.3, courses: 2, ends: 'wood' },
    },
    { p: 'chimney', at: [1.25, 6, 2.5], o: { w: 1, d: 1, h: 2.25, pots: 1, skin: 'trim' } },

    // The balcony and its flowers.
    { p: 'balcony', at: [0, 2.6, -2.625], o: { w: 5.75, out: 1.1, h: 0.9, skin: 'wood' } },
    { p: 'flower_box', at: [0, 3.3, -3.725], o: { w: 1.75, skin: 'trim', flowers: 'awning' }, row: [3, 1.9] },
    { p: 'door', at: [0, 2.85, -2.625], o: { w: 1.25, h: 2.25, glass: 'full' } },
    { p: 'window', at: [1.85, 3.6, -2.625], o: { w: 1.25, h: 1.25, shutters: true } },
    { p: 'window', at: [-1.85, 3.6, -2.625], o: { w: 1.25, h: 1.25, shutters: true } },
    { p: 'round_window', at: [0, 6.05, -2.625], o: { r: 0.5, bars: 'none' } },

    { p: 'door', at: [0, 0.1, -2.625], o: { w: 1.25, h: 2.25, top: 'arch' } },
    { p: 'window', at: [1.85, 0.85, -2.625], o: { w: 1.25, h: 1.25, shutters: true } },
    { p: 'window', at: [-1.85, 0.85, -2.625], o: { w: 1.25, h: 1.25, shutters: true } },

    { p: 'window', at: [2.875, 0.85, 1], turn: 6, o: { w: 1.25, h: 1.25 }, row: [2, 3], up: [2, 2.75] },
    { p: 'window', at: [-2.875, 0.85, 1], turn: 2, o: { w: 1.25, h: 1.25 }, row: [2, 3], up: [2, 2.75] },
    { p: 'door', at: [1.4, 0.1, 4.625], turn: 4, o: { w: 1.25, h: 2.25, glass: 'full' } },
    { p: 'window', at: [-1.4, 0.85, 4.625], turn: 4, o: { w: 1.25, h: 1.25, shutters: true } },
    { p: 'balcony', at: [0, 2.6, 4.625], turn: 4, o: { w: 4.5, out: 0.9, h: 0.9, skin: 'wood' } },
    {
      p: 'flower_box',
      at: [0, 3.3, 5.525],
      turn: 4,
      o: { w: 1.75, skin: 'trim', flowers: 'awning' },
      row: [2, 2],
    },
    { p: 'door', at: [0, 2.85, 4.625], turn: 4, o: { w: 1.25, h: 2.25, glass: 'full' } },
    { p: 'window', at: [0, 3.6, 4.625], turn: 4, o: { w: 1.25, h: 1.25 }, row: [2, 3.7] },
    { p: 'crates', at: [2.75, 0, 5.75], o: { n: 3, size: 0.75, skin: 'wood' } },
    { p: 'tree_spot', at: [-2.25, 0, 6.75] },
  ],
};
export default recipe;
