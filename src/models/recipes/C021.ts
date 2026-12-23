import type { Recipe } from '../kit/recipe';

/**
 * The gift shop: a white box with its lid on, tied up in ribbon, with a bow you can see from the next
 * street.
 */
const recipe: Recipe = {
  v: 1,
  id: 'C021',
  name: 'Gift shop',
  w: 8,
  d: 8,
  paint: { wall: 'white', awning: 'red', sign: 'yellow', accent: 'tomato', door: 'teal' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 8, of: 'paving' } },
    { p: 'block', at: [0, 0, 1], o: { w: 6.75, d: 5.25, h: 3.25 } },
    { p: 'block', at: [0, 3.25, 1], o: { w: 7.25, d: 5.75, h: 1 } },
    { p: 'gift_ribbon', at: [0, 4.25, 1], o: { w: 7.25, d: 5.75, h: 1, off: -1, bow: 4 } },
    { p: 'panel', at: [-1, 0, -1.6], o: { w: 0.75, h: 3.25, skin: 'accent' } },
    { p: 'panel', at: [-1, 0, 3.6], turn: 4, o: { w: 0.75, h: 3.25, skin: 'accent' } },

    // The front.
    {
      p: 'top_light_front',
      at: [1.35, 0.1, -1.6],
      o: { w: 3.5, h: 2.75, panes: 1, door: 'none', skin: 'trim' },
    },
    { p: 'door', at: [-2.35, 0.1, -1.6], o: { w: 1.5, h: 2.75, glass: 'full' } },
    { p: 'planter', at: [3, 0, -2.6], o: { w: 0.75, d: 0.75, skin: 'accent', tall: 0.75 } },
    { p: 'planter', at: [-3.4, 0, -2.6], o: { w: 0.75, d: 0.75, skin: 'accent', tall: 0.75 } },

    // The sides and the back.
    { p: 'window', at: [3.35, 0.9, 1], turn: 6, o: { w: 1.25, h: 1.75 }, row: [2, 2.75] },
    { p: 'window', at: [-3.35, 0.9, 1], turn: 2, o: { w: 1.25, h: 1.75 }, row: [2, 2.75] },
    { p: 'door', at: [1.25, 0.1, 3.6], turn: 4, o: { w: 1.25, h: 2.25 } },
  ],
};
export default recipe;
