import type { Recipe } from '../kit/recipe';

/**
 * The pet shop: a front with two ears, round eyes for windows, a nose and whiskers, and a tail curling up
 * at the back.
 */
const recipe: Recipe = {
  v: 1,
  id: 'C003-3',
  name: 'Pet shop',
  w: 8,
  d: 8,
  paint: {
    wall: 'apricot',
    wall_alt: 'cream',
    awning: 'blue',
    sign: 'yellow',
    accent: 'coral',
    door: 'navy',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 8, of: 'paving' } },
    { p: 'block', at: [0, 0, 1], o: { w: 7.25, d: 5.25, h: 5.75, top: 'paving' } },
    { p: 'eared_front', at: [0, 0, -1.6], o: { w: 7.25, h: 6.75, ear: 1.75, d: 0.5, nose: 4.35 } },
    { p: 'curled_tail', at: [2.2, 5.75, 3.15], o: { h: 3.5 } },

    // The face, a collar under it, and the shop.
    { p: 'round_window', at: [0, 5.35, -2.1], o: { r: 0.85, bars: 'none' }, row: [2, 3.25] },
    { p: 'fascia', at: [0, 3.1, -2.1], o: { w: 7.25, h: 0.5, out: 0.3, skin: 'awning' } },
    {
      p: 'top_light_front',
      at: [0, 0.1, -2.1],
      o: { w: 6, h: 2.75, panes: 2, door: 'middle', skin: 'trim' },
    },
    { p: 'crates', at: [2.6, 0, -3.2], o: { n: 3, size: 0.75 } },
    { p: 'planter', at: [-2.4, 0, -3.2], o: { w: 1.75, d: 0.75, of: 'grass' } },

    // The sides and the back.
    { p: 'window', at: [3.6, 0.9, 1.25], turn: 6, o: { w: 1.25, h: 1.5 }, up: [2, 3] },
    { p: 'window', at: [-3.6, 0.9, 1.25], turn: 2, o: { w: 1.25, h: 1.5 }, up: [2, 3] },
    { p: 'door', at: [-1.5, 0.1, 3.6], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'window', at: [0, 3.9, 3.6], turn: 4, o: { w: 1.25, h: 1.5 }, row: [2, 2.5] },
  ],
};
export default recipe;
