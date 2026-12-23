import type { Recipe } from '../kit/recipe';

/**
 * The launderette: two machines as big as the front, with doors to look in at, and the washing out on
 * lines across the roof.
 */
const recipe: Recipe = {
  v: 1,
  id: 'C002',
  name: 'Launderette',
  w: 8,
  d: 16,
  paint: { wall: 'lagoon', wall_alt: 'white', awning: 'blue', sign: 'yellow', accent: 'coral', door: 'navy' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 16, of: 'paving' } },
    { p: 'block', at: [0, 0, -1.5], o: { w: 7, d: 9, h: 3.75, top: 'paving' } },
    { p: 'roof_kerb', at: [0, 3.75, -1.5], o: { w: 7, d: 9 } },
    { p: 'washing_line', at: [0, 3.75, -4.25], o: { w: 6, h: 2, n: 5, first: 0 } },
    { p: 'washing_line', at: [0, 3.75, -1.75], o: { w: 6, h: 2, n: 5, first: 2 } },
    { p: 'washing_line', at: [0, 3.75, 0.75], o: { w: 6, h: 2, n: 4, first: 4 } },
    { p: 'air_unit', at: [2, 3.75, 2], o: { w: 1.75, d: 1.25, h: 0.75 } },

    // The front: the machines, and the door beside them.
    { p: 'panel', at: [0.05, 0.1, -6], o: { w: 2.35, h: 2.75, out: 0.15, skin: 'trim' } },
    { p: 'panel', at: [-2.35, 0.1, -6], o: { w: 2.25, h: 2.75, out: 0.15, skin: 'trim' } },
    {
      p: 'lens_window',
      at: [0.05, 1.3, -6.1],
      o: { r: 0.95, out: 0.4, skin: 'metal', ring: 'accent', sides: 10 },
    },
    {
      p: 'lens_window',
      at: [-2.35, 1.3, -6.1],
      o: { r: 0.95, out: 0.4, skin: 'metal', ring: 'accent', sides: 10 },
    },
    { p: 'door', at: [2.3, 0.1, -6], o: { w: 1.5, h: 2.75, glass: 'full' } },
    { p: 'fascia', at: [0, 2.9, -6], o: { w: 7, h: 0.85, out: 0.45, skin: 'awning' } },

    // The sides, and the yard at the back.
    { p: 'window', at: [3.5, 1, -1.5], turn: 6, o: { w: 1.25, h: 1.5 }, row: [2, 3.5] },
    { p: 'window', at: [-3.5, 1, -1.5], turn: 2, o: { w: 1.25, h: 1.5 }, row: [2, 3.5] },
    { p: 'door', at: [-1.75, 0.1, 3], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'window', at: [1.25, 1, 3], turn: 4, o: { w: 1.75, h: 1.25 } },
    { p: 'hedge', at: [0, 0, 7.5], o: { w: 7.75, d: 0.75, h: 1 } },
  ],
};
export default recipe;
