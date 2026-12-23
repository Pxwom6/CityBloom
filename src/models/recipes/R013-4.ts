import type { Recipe } from '../kit/recipe';

/** The little ocean liner: a round-nosed house in two decks, with portholes, a bridge and a funnel for a chimney. */
const recipe: Recipe = {
  v: 1,
  id: 'R013-4',
  name: 'Little ocean liner',
  w: 8,
  d: 16,
  paint: {
    wall: 'lagoon',
    wall_alt: 'cream',
    roof: 'slate',
    accent: 'tomato',
    door: 'sunflower',
    wood: 'oak',
    awning: 'red',
    sign: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 16 } },
    { p: 'ground', at: [0, 0, -6.1], o: { w: 1.75, d: 3.75, of: 'paving', layer: 1 } },
    { p: 'hedge', at: [2.6, 0, -7.55], o: { w: 2.5, d: 0.75, h: 0.75 } },
    { p: 'hedge', at: [-2.6, 0, -7.55], o: { w: 2.5, d: 0.75, h: 0.75 } },

    // Two decks, the lower in colour, the upper in white.
    { p: 'block', at: [0, 0, -0.5], o: { w: 6.5, d: 7.5, h: 3, corner: 'round', which: 'front', r: 2.5 } },
    {
      p: 'block',
      at: [0, 3, -0.5],
      o: { w: 6.5, d: 7.5, h: 3, corner: 'round', which: 'front', r: 2.5, skin: 'trim', top: 'wood' },
    },
    {
      p: 'band',
      at: [0, 5.95, -0.5],
      o: {
        w: 6.5,
        d: 7.5,
        corner: 'round',
        which: 'front',
        r: 2.5,
        style: 'line',
        h: 0.25,
        out: 0.05,
        skin: 'accent',
      },
    },

    // The bow: the door, and windows round the curve.
    { p: 'door', at: [0, 0.1, -4.25], o: { w: 1.25, h: 2.25, top: 'round' } },
    { p: 'canopy', at: [0, 2.5, -4.25], o: { w: 1.75, out: 0.75, h: 0.2, skin: 'accent' } },
    { p: 'window', at: [2.45, 3.7, -3.45], turn: 7, o: { w: 1.25, h: 1.5, frame: 'thin' } },
    { p: 'window', at: [-2.45, 3.7, -3.45], turn: 1, o: { w: 1.25, h: 1.5, frame: 'thin' } },
    { p: 'window', at: [0, 3.7, -4.25], o: { w: 1.25, h: 1.5, frame: 'thin' } },
    { p: 'round_window', at: [2.45, 1.6, -3.45], turn: 7, o: { r: 0.5, bars: 'none' } },
    { p: 'round_window', at: [-2.45, 1.6, -3.45], turn: 1, o: { r: 0.5, bars: 'none' } },

    // Portholes below, a long window above.
    { p: 'round_window', at: [3.25, 1.6, 0.6], turn: 6, o: { r: 0.5, bars: 'none' }, row: [3, 1.75] },
    { p: 'round_window', at: [-3.25, 1.6, 0.6], turn: 2, o: { r: 0.5, bars: 'none' }, row: [3, 1.75] },
    { p: 'window', at: [3.25, 3.7, 0.6], turn: 6, o: { w: 1.25, h: 1.5, frame: 'thin' }, row: [3, 1.75] },
    { p: 'window', at: [-3.25, 3.7, 0.6], turn: 2, o: { w: 1.25, h: 1.5, frame: 'thin' }, row: [3, 1.75] },
    { p: 'door', at: [0, 0.1, 3.25], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'window', at: [0, 3.7, 3.25], turn: 4, o: { w: 1.25, h: 1.5 }, row: [2, 2.5] },

    // The bridge, the funnel and the mast.
    { p: 'block', at: [0, 6, 0], o: { w: 3.5, d: 2.75, h: 2, skin: 'trim' } },
    { p: 'canopy', at: [0, 7.9, -1.375], o: { w: 4, out: 0.5, h: 0.25, skin: 'accent' } },
    { p: 'window', at: [0, 6.6, -1.375], o: { w: 1, h: 1, frame: 'thin' }, row: [3, 1.1] },
    { p: 'turret', at: [0, 6, 2], o: { r: 0.75, h: 3.25, skin: 'accent' } },
    { p: 'turret_band', at: [0, 8.1, 2], o: { r: 0.75, h: 0.6, out: 0.05 } },
    { p: 'pennant', at: [0, 6, -3.5], o: { h: 1.75, skin: 'sign' } },
    { p: 'parasol', at: [1.6, 0, 5.5] },
    { p: 'tree_spot', at: [-2.25, 0, 6.25] },
  ],
};
export default recipe;
