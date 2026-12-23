import type { Recipe } from '../kit/recipe';

/**
 * The shoe shop: a lace-up boot with a door in it, its side to the street.
 */
const recipe: Recipe = {
  v: 1,
  id: 'C012-3',
  name: 'Shoe shop',
  w: 8,
  d: 8,
  paint: { wall: 'rose', awning: 'blue', sign: 'yellow', accent: 'walnut', door: 'teal' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 8, of: 'paving' } },
    { p: 'giant_boot', at: [0, 0, 0.9], o: { w: 7.25, d: 4.75, h: 6.75 } },

    // The front.
    {
      p: 'top_light_front',
      at: [0.9, 0.5, -1.45],
      o: { w: 4.5, h: 2.5, panes: 1, door: 'right', skin: 'trim' },
    },
    { p: 'stairs', at: [-0.6, 0, -1.55], o: { w: 1.75, n: 2, rise: 0.5 } },
    { p: 'awning', at: [1.5, 3.85, -1.45], o: { w: 3.5, out: 1, drop: 0.5, stripes: 5, edge: 0.3 } },
    { p: 'window', at: [1.6, 4.25, -1.45], o: { w: 1.25, h: 1.5 }, row: [2, 1.6] },
    { p: 'crates', at: [2, 0, -3], o: { n: 3, size: 0.75, skin: 'awning' } },

    // The heel and the back.
    { p: 'window', at: [3.4, 1.1, 0.9], turn: 6, o: { w: 1.25, h: 1.5 }, up: [2, 3.15] },
    { p: 'door', at: [0.9, 0.5, 3.25], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'stairs', at: [0.9, 0, 3.4], turn: 4, o: { w: 1.5, n: 1, rise: 0.5, tread: 0.35 } },
    { p: 'window', at: [1.6, 4.25, 3.25], turn: 4, o: { w: 1.25, h: 1.5 }, row: [2, 1.6] },
  ],
};
export default recipe;
