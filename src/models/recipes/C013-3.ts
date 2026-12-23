import type { Recipe } from '../kit/recipe';

/**
 * The record shop: a record as tall as a storey standing on its edge on the roof.
 */
const recipe: Recipe = {
  v: 1,
  id: 'C013-3',
  name: 'Record shop',
  w: 8,
  d: 8,
  paint: {
    wall: 'periwinkle',
    wall_alt: 'peach',
    awning: 'red',
    sign: 'yellow',
    accent: 'marigold',
    door: 'navy',
    metal: 'coal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 8, of: 'paving' } },
    { p: 'block', at: [0, 0, 1.1], o: { w: 7, d: 5.25, h: 3.25, skin: 'wall_alt' } },
    { p: 'block', at: [0, 3.25, 1.1], o: { w: 7, d: 5.25, h: 2.75, top: 'paving' } },
    { p: 'roof_kerb', at: [0, 6, 1.1], o: { w: 7, d: 5.25 } },
    { p: 'giant_record', at: [0, 6, -0.9], o: { r: 2.25, sunk: 0.75 } },

    // The front.
    {
      p: 'top_light_front',
      at: [0, 0.1, -1.5],
      o: { w: 6.25, h: 2.75, panes: 2, door: 'right', skin: 'door' },
    },
    { p: 'fascia', at: [0, 3, -1.5], o: { w: 7, h: 0.6, out: 0.5, skin: 'awning' } },
    { p: 'window', at: [0, 4.1, -1.5], o: { w: 1.5, h: 1.25 }, row: [3, 2.1] },
    { p: 'wares', at: [1.6, 0, -2.9], o: { of: 'books', w: 2.75, d: 1 } },

    // The sides and the back.
    { p: 'window', at: [3.5, 0.9, 1.1], turn: 6, o: { w: 1.25, h: 1.5 }, up: [2, 3] },
    { p: 'window', at: [-3.5, 0.9, 1.1], turn: 2, o: { w: 1.25, h: 1.5 }, up: [2, 3] },
    { p: 'door', at: [1.5, 0.1, 3.7], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'window', at: [0, 3.9, 3.7], turn: 4, o: { w: 1.25, h: 1.5 }, row: [2, 2.5] },
  ],
};
export default recipe;
