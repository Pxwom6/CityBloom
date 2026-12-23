import type { Recipe } from '../kit/recipe';

/** The rooftop village: a quiet pastel block, and on its roof three small houses with gardens and washing out. */
const recipe: Recipe = {
  v: 1,
  id: 'R102-3',
  name: 'Rooftop-village flats',
  w: 16,
  d: 16,
  paint: {
    wall: 'sky',
    wall_alt: 'cream',
    roof: 'terracotta',
    accent: 'tomato',
    door: 'tomato',
    awning: 'red',
    sign: 'yellow',
    metal: 'gunmetal',
    wood: 'larch',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16 } },
    { p: 'ground', at: [0, 0, -6.75], o: { w: 2.5, d: 2.5, of: 'paving', layer: 1 } },
    { p: 'hedge', at: [0, 0, -7.25], o: { w: 5.5, d: 0.75, h: 0.75 }, row: [2, 9.25] },

    { p: 'block', at: [0, 0, 0], o: { w: 15.5, d: 11, h: 3.25, skin: 'wall_alt' } },
    { p: 'block', at: [0, 3.25, 0], o: { w: 15.5, d: 11, h: 7.25, top: 'grass' } },
    { p: 'flat_cornice', at: [0, 3.1, -5.5], o: { w: 15.5, h: 0.3, out: 0.2, style: 'line' } },
    { p: 'flat_cornice', at: [0, 10, -5.5], o: { w: 15.5, h: 0.75, out: 0.35, style: 'shelf' } },
    { p: 'flat_rim', at: [0, 10.5, 0], o: { w: 15.5, d: 11, h: 0.75, sides: 'all but the front' } },

    // The village.
    { p: 'block', at: [-4.75, 10.5, -0.75], o: { w: 4, d: 5, h: 2.25, skin: 'wall_alt' } },
    {
      p: 'house_roof',
      at: [-4.75, 12.75, -0.75],
      o: { w: 4, d: 5, rise: 2.25, eave: 0.25, courses: 2, ends: 'wall_alt' },
    },
    { p: 'door', at: [-5.5, 10.6, -3.25], o: { w: 1, h: 2, glass: 'light' } },
    { p: 'window', at: [-4, 11.2, -3.25], o: { w: 1.25, h: 1.1 } },
    { p: 'block', at: [0.5, 10.5, 1.5], o: { w: 3.5, d: 4, h: 2.25, skin: 'accent' } },
    {
      p: 'house_roof',
      at: [0.5, 12.75, 1.5],
      o: { w: 3.5, d: 4, rise: 2, eave: 0.25, courses: 2, ends: 'accent' },
    },
    { p: 'door', at: [0.5, 10.6, -0.5], o: { w: 1.25, h: 2, glass: 'light' } },
    { p: 'block', at: [5, 10.5, -1.25], o: { w: 4, d: 4.5, h: 2.5, skin: 'wall_alt' } },
    {
      p: 'house_roof',
      at: [5, 13, -1.25],
      turn: 2,
      o: { w: 4.5, d: 4, rise: 2, eave: 0.25, courses: 2, ends: 'wall_alt' },
    },
    { p: 'door', at: [4.25, 10.6, -3.5], o: { w: 1, h: 2, glass: 'light' } },
    { p: 'window', at: [5.75, 11.2, -3.5], o: { w: 1.25, h: 1.25 } },
    { p: 'chimney', at: [5.75, 13.75, 0], o: { w: 0.75, d: 0.75, h: 1.75, skin: 'wall_alt' } },
    { p: 'washing', at: [0.4, 10.5, -3.5], o: { w: 4.25, n: 5 } },
    { p: 'tree_spot', at: [-1.75, 0, 7] },

    // Five storeys' worth of plain, broad windows below.
    { p: 'canopy', at: [0, 2.75, -5.5], o: { w: 3, out: 1.25, h: 0.25, skin: 'accent' } },
    { p: 'door', at: [0, 0.1, -5.5], o: { w: 2, h: 2.5, glass: 'light', leaves: 2 } },
    { p: 'window', at: [4.75, 0.9, -5.5], o: { w: 2, h: 1.6, bars: 'middle' }, row: [2, 3.25] },
    { p: 'window', at: [-4.75, 0.9, -5.5], o: { w: 2, h: 1.6, bars: 'middle' }, row: [2, 3.25] },
    { p: 'window', at: [0, 4.1, -5.5], o: { w: 2, h: 1.75, bars: 'middle' }, row: [3, 4.75], up: [2, 3.1] },
    {
      p: 'flower_box',
      at: [0, 3.8, -5.5],
      o: { w: 2.25, skin: 'trim', flowers: 'awning' },
      row: [3, 4.75],
      up: [2, 3.1],
    },
    {
      p: 'window',
      at: [0, 0.9, 5.5],
      turn: 4,
      o: { w: 1.75, h: 1.6, frame: 'thin' },
      row: [4, 3.6],
      up: [3, 3.15],
    },
    {
      p: 'window',
      at: [7.75, 0.9, 0],
      turn: 6,
      o: { w: 1.5, h: 1.6, frame: 'flat' },
      row: [2, 4.5],
      up: [3, 3.15],
    },
    {
      p: 'window',
      at: [-7.75, 0.9, 0],
      turn: 2,
      o: { w: 1.5, h: 1.6, frame: 'flat' },
      row: [2, 4.5],
      up: [3, 3.15],
    },
    { p: 'tree_spot', at: [5.5, 0, 6.75] },
  ],
};
export default recipe;
