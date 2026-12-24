import type { Recipe } from '../kit/recipe';

/**
 * The florist: a glasshouse for an upstairs, white bars and a raised ridge, buckets of flowers at the door.
 */
const recipe: Recipe = {
  v: 1,
  id: 'C023-3',
  name: 'Florist',
  w: 8,
  d: 8,
  paint: {
    wall: 'white',
    awning: 'green',
    sign: 'yellow',
    accent: 'coral',
    door: 'teal',
    glass: 'shopglass',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 8, of: 'paving' } },
    { p: 'block', at: [0, 0, 1.1], o: { w: 7, d: 5.25, h: 3.5 } },
    { p: 'block', at: [0, 3.5, 1.1], o: { w: 6.5, d: 4.75, h: 1.75, skin: 'trim' } },
    { p: 'ribbon', at: [0, 3.75, -1.25], o: { w: 6.25, h: 1.4, runs: 3, frame: 'thin' } },
    { p: 'ribbon', at: [0, 3.75, 3.45], turn: 4, o: { w: 6.25, h: 1.4, runs: 3, frame: 'thin' } },
    { p: 'ribbon', at: [3.25, 3.75, 1.1], turn: 6, o: { w: 4.5, h: 1.4, runs: 2, frame: 'thin' } },
    { p: 'ribbon', at: [-3.25, 3.75, 1.1], turn: 2, o: { w: 4.5, h: 1.4, runs: 2, frame: 'thin' } },
    { p: 'glass_roof', at: [0, 5.25, 1.1], o: { w: 6.75, d: 5, rise: 2.5, bays: 2, bars: 2 } },

    // The front.
    {
      p: 'top_light_front',
      at: [0, 0.1, -1.5],
      o: { w: 6, h: 2.75, panes: 2, door: 'middle', skin: 'trim' },
    },
    { p: 'flower_box', at: [0, 3.05, -1.5], o: { w: 6, skin: 'trim', flowers: 'accent' } },
    { p: 'wares', at: [2.4, 0, -2.9], o: { of: 'flowers', w: 2.1, d: 1.4 } },
    { p: 'wares', at: [-2.4, 0, -2.9], o: { of: 'flowers', w: 2.1, d: 1.4 } },

    // The sides and the back.
    { p: 'window', at: [3.5, 0.9, 1.1], turn: 6, o: { w: 1.25, h: 1.75 }, row: [2, 2.25] },
    { p: 'window', at: [-3.5, 0.9, 1.1], turn: 2, o: { w: 1.25, h: 1.75 }, row: [2, 2.25] },
    { p: 'door', at: [1.5, 0.1, 3.7], turn: 4, o: { w: 1.25, h: 2.25 } },
  ],
};
export default recipe;
