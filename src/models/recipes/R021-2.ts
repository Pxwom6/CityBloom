import type { Recipe } from '../kit/recipe';

/** The floating-roof pavilion: walls of glass round a stone chimney, and a lawn for a roof that seems to float. */
const recipe: Recipe = {
  v: 1,
  id: 'R021-2',
  name: 'Floating-roof pavilion',
  w: 8,
  d: 16,
  paint: {
    wall: 'white',
    wall_alt: 'white',
    roof: 'slate',
    accent: 'gravel',
    door: 'sunflower',
    wood: 'oak',
    awning: 'blue',
    sign: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 16 } },
    { p: 'ground', at: [1.4, 0, -6], o: { w: 4.25, d: 3, of: 'paving', layer: 1 } },
    { p: 'ground', at: [1.4, 0, -6], o: { w: 3.25, d: 2, of: 'water', layer: 2 } },
    { p: 'ground', at: [-1.9, 0, -5.25], o: { w: 1.5, d: 5.5, of: 'paving', layer: 1 } },

    // Glass on three sides, the roof lying over it.
    { p: 'block', at: [0, 0, 0.75], o: { w: 5.5, d: 6.75, h: 3 } },
    { p: 'block', at: [0, 3, 0.4], o: { w: 7.5, d: 9, h: 0.45, skin: 'trim', top: 'paving' } },
    { p: 'pillars', at: [0, 0, -3.6], o: { w: 7, n: 2, h: 3, style: 'post' } },
    { p: 'block', at: [2.6, 0, 1.75], o: { w: 0.75, d: 2.75, h: 5.25, skin: 'accent' } },
    {
      p: 'planter',
      at: [-0.6, 3.45, 2.35],
      o: { w: 5.25, d: 2.1, h: 0.25, skin: 'trim', of: 'grass', tall: 0.25 },
    },
    {
      p: 'planter',
      at: [-0.6, 3.45, -2.5],
      o: { w: 5.25, d: 1.75, h: 0.25, skin: 'trim', of: 'hedge', tall: 0.25 },
    },
    { p: 'skylight', at: [-0.6, 3.45, -0.25], o: { w: 2, d: 1.5, h: 0.75 } },

    {
      p: 'window',
      at: [0.75, 0.3, -2.625],
      o: { w: 1.75, h: 2.4, bars: 'none', frame: 'thin' },
      row: [2, 1.85],
    },
    {
      p: 'window',
      at: [-2.75, 0.3, 0.75],
      turn: 2,
      o: { w: 1.75, h: 2.4, bars: 'none', frame: 'thin' },
      row: [3, 1.95],
    },
    { p: 'window', at: [2.75, 0.3, -1], turn: 6, o: { w: 1.75, h: 2.4, bars: 'none', frame: 'thin' } },
    {
      p: 'window',
      at: [0, 0.3, 4.125],
      turn: 4,
      o: { w: 1.75, h: 2.4, bars: 'none', frame: 'thin' },
      row: [2, 2.25],
    },
    { p: 'door', at: [-1.9, 0.1, -2.625], o: { w: 1.25, h: 2.5, glass: 'full' } },

    { p: 'topiary', at: [3.3, 0, -3.6], o: { shape: 'ball', r: 0.5, h: 1.25 } },
    { p: 'topiary', at: [-3.3, 0, -6.9], o: { shape: 'ball', r: 0.5, h: 1.25 } },
    { p: 'hedge', at: [0, 0, 7.55], o: { w: 7.5, d: 0.75, h: 1 } },
    { p: 'tree_spot', at: [2.25, 0, 6] },
  ],
};
export default recipe;
