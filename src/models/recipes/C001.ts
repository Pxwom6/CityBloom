import type { Recipe } from '../kit/recipe';

/**
 * The bakery: a brick box with a loaf as long as the shop on its roof, a chimney for the oven, and a rack
 * of buns out on the pavement.
 */
const recipe: Recipe = {
  v: 1,
  id: 'C001',
  name: 'Bakery',
  w: 8,
  d: 8,
  paint: {
    wall: 'brick',
    wall_alt: 'cream',
    awning: 'red',
    sign: 'yellow',
    accent: 'marigold',
    door: 'navy',
    wood: 'crust',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 8, of: 'paving' } },
    { p: 'block', at: [0, 0, 1.1], o: { w: 7, d: 5.25, h: 3.75, top: 'paving' } },
    { p: 'roof_kerb', at: [0, 3.75, 1.1], o: { w: 7, d: 5.25 } },
    { p: 'giant_loaf', at: [0, 4.1, -0.15], o: { size: 5.25 } },
    { p: 'chimney', at: [2.5, 3.75, 2.9], o: { w: 1, d: 1, h: 3.25, pots: 2, skin: 'wall' } },

    // The front.
    {
      p: 'top_light_front',
      at: [0, 0.1, -1.5],
      o: { w: 6.25, h: 2.75, panes: 2, door: 'left', skin: 'trim' },
    },
    { p: 'awning', at: [0, 3.5, -1.5], o: { w: 7, out: 1.25, drop: 0.75, stripes: 7, edge: 0.3 } },
    { p: 'wares', at: [-1.7, 0, -3.1], o: { of: 'loaves', w: 2.25, d: 1 } },

    // The sides and the back: the baker's door, and flour by it.
    { p: 'window', at: [3.5, 1, 1.1], turn: 6, o: { w: 1.25, h: 1.5, top: 'arch' } },
    { p: 'window', at: [-3.5, 1, 1.1], turn: 2, o: { w: 1.25, h: 1.5, top: 'arch' } },
    { p: 'door', at: [1.75, 0.1, 3.7], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'window', at: [-1.25, 1, 3.7], turn: 4, o: { w: 1.5, h: 1.25 } },
  ],
};
export default recipe;
