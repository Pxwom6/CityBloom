import type { Recipe } from '../kit/recipe';

/**
 * The ice-cream kiosk: somebody dropped their cone on it. A little hut under a splat of ice cream, the
 * cone upside down on top.
 */
const recipe: Recipe = {
  v: 1,
  id: 'C001-2',
  name: 'Ice-cream kiosk',
  w: 8,
  d: 8,
  paint: {
    wall: 'white',
    wall_alt: 'blush',
    awning: 'blue',
    sign: 'red',
    accent: 'tomato',
    door: 'teal',
    wood: 'waffle',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 8, of: 'paving' } },
    { p: 'block', at: [0, 0, 0.5], o: { w: 5, d: 5, h: 3.25, skin: 'wall' } },
    { p: 'dropped_cone', at: [0, 3.25, 0.5], o: { r: 3.25, h: 3.25, drip: 0.65 } },

    // Hatches at the front and one side, a counter under each.
    {
      p: 'top_light_front',
      at: [0, 0.6, -2],
      o: { w: 4, h: 2.25, panes: 2, door: 'none', skin: 'trim', base: 0 },
    },
    {
      p: 'top_light_front',
      at: [-2.5, 0.6, 0.5],
      turn: 2,
      o: { w: 3.25, h: 2.25, panes: 1, door: 'none', skin: 'trim', base: 0 },
    },
    { p: 'panel', at: [0, 0.1, -2], o: { w: 4.5, h: 0.75, out: 0.45, skin: 'accent' } },
    { p: 'panel', at: [-2.5, 0.1, 0.5], turn: 2, o: { w: 3.5, h: 0.75, out: 0.35, skin: 'accent' } },
    { p: 'window', at: [2.5, 1, 0.5], turn: 6, o: { w: 1.5, h: 1.25 } },
    { p: 'door', at: [-1.1, 0.1, 3], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'window', at: [1, 1, 3], turn: 4, o: { w: 1.25, h: 1.25 } },
    { p: 'parasol', at: [2.9, 0, -2.9], o: { r: 1, skin: 'awning' } },
  ],
};
export default recipe;
