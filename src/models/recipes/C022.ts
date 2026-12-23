import type { Recipe } from '../kit/recipe';

/**
 * The piano shop: a grand piano with its lid up, the keys a canopy over the door.
 */
const recipe: Recipe = {
  v: 1,
  id: 'C022',
  name: 'Piano shop',
  w: 8,
  d: 16,
  paint: {
    wall: 'coal',
    awning: 'red',
    sign: 'yellow',
    accent: 'sunflower',
    door: 'navy',
    metal: 'coal',
    frame: 'snow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 16, of: 'grass' } },
    { p: 'ground', at: [0, 0, -5], o: { w: 8, d: 6, of: 'paving', layer: 1 } },
    { p: 'piano_case', at: [0, 0, -0.75], o: { w: 7.25, d: 12, h: 3.75, open: 3 } },
    { p: 'keyboard', at: [0, 2.95, -6.75], o: { w: 7.25, out: 1, keys: 11 } },

    // The front.
    {
      p: 'top_light_front',
      at: [0, 0.15, -6.75],
      o: { w: 6.25, h: 2.75, panes: 2, door: 'middle', skin: 'metal' },
    },

    // The long side, the curve and the back.
    { p: 'window', at: [3.6, 1, -1], turn: 6, o: { w: 1.25, h: 1.75 }, row: [3, 3] },
    { p: 'window', at: [-3.6, 1, -4.5], turn: 2, o: { w: 1.25, h: 1.75 } },
    { p: 'door', at: [2, 0.1, 5.25], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'parasol', at: [-2.25, 0, 4], o: { r: 1, skin: 'awning' } },
    { p: 'hedge', at: [0, 0, 7.5], o: { w: 7.75, d: 0.75, h: 1 } },
  ],
};
export default recipe;
