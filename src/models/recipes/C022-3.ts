import type { Recipe } from '../kit/recipe';

/**
 * The chocolate shop: a bar of it leaning on the roof, half out of its wrapper, tipped to the street.
 */
const recipe: Recipe = {
  v: 1,
  id: 'C022-3',
  name: 'Chocolatier',
  w: 8,
  d: 8,
  paint: {
    wall: 'ivory',
    wall_alt: 'white',
    awning: 'red',
    sign: 'yellow',
    accent: 'sunflower',
    door: 'plum',
    wood: 'walnut',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 8, of: 'paving' } },
    { p: 'block', at: [0, 0, 1.1], o: { w: 6.75, d: 5, h: 3.25 } },
    { p: 'chocolate_roof', at: [0, 3.25, 1.1], o: { w: 6.75, d: 5, rise: 3 } },

    // The front.
    {
      p: 'top_light_front',
      at: [0, 0.1, -1.4],
      o: { w: 6, h: 2.75, panes: 2, door: 'middle', skin: 'accent' },
    },
    { p: 'wares', at: [2.2, 0, -2.9], o: { of: 'sweets', w: 1.75, d: 1 } },
    { p: 'planter', at: [-2.4, 0, -2.9], o: { w: 1.25, d: 0.75, skin: 'trim', tall: 0.75 } },

    // The sides and the back.
    { p: 'window', at: [3.35, 1, 1.1], turn: 6, o: { w: 1.25, h: 1.5 }, row: [2, 2.25] },
    { p: 'window', at: [-3.35, 1, 1.1], turn: 2, o: { w: 1.25, h: 1.5 }, row: [2, 2.25] },
    { p: 'door', at: [1.75, 0.1, 3.6], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'window', at: [-1, 1, 3.6], turn: 4, o: { w: 1.5, h: 1.25 } },
    { p: 'window', at: [0, 4.1, 3.6], turn: 4, o: { w: 1.25, h: 1.25 }, row: [2, 2.5] },
  ],
};
export default recipe;
