import type { Recipe } from '../kit/recipe';

/**
 * The barber: a small neat shop, and beside its door a striped pole twice as tall as it is.
 */
const recipe: Recipe = {
  v: 1,
  id: 'C011',
  name: 'Barber',
  w: 8,
  d: 8,
  paint: {
    wall: 'lagoon',
    awning: 'red',
    sign: 'yellow',
    accent: 'tomato',
    door: 'navy',
    metal: 'sunflower',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 8, of: 'paving' } },
    { p: 'block', at: [0.25, 0, 1.1], o: { w: 6.5, d: 5.25, h: 3.75, top: 'paving' } },
    { p: 'roof_kerb', at: [0.25, 3.75, 1.1], o: { w: 6.5, d: 5.25 } },
    { p: 'barber_pole', at: [-2.9, 0, -2.45], o: { r: 0.6, h: 7.25, turns: 7 } },

    // The front.
    {
      p: 'top_light_front',
      at: [0.5, 0.1, -1.5],
      o: { w: 5.5, h: 2.75, panes: 2, door: 'middle', skin: 'door' },
    },
    { p: 'fascia', at: [0.25, 3, -1.5], o: { w: 6.5, h: 0.75, out: 0.5, skin: 'trim' } },
    { p: 'seat', at: [1.75, 0, -2.6], o: { w: 2, skin: 'accent' } },

    // The sides and the back.
    { p: 'window', at: [3.5, 1, 1.1], turn: 6, o: { w: 1.25, h: 1.5 }, row: [2, 2.25] },
    { p: 'window', at: [-3, 1, 1.1], turn: 2, o: { w: 1.25, h: 1.5 }, row: [2, 2.25] },
    { p: 'door', at: [1.75, 0.1, 3.7], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'window', at: [-1, 1, 3.7], turn: 4, o: { w: 1.5, h: 1.25 } },
    { p: 'air_unit', at: [1.5, 3.75, 2.3], o: { w: 1.5, d: 1.25, h: 0.75 } },
  ],
};
export default recipe;
