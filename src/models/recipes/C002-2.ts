import type { Recipe } from '../kit/recipe';

/**
 * The paint shop: a tin of paint two storeys tall for a corner tower, running over at the rim, and a row
 * of colour cards over the window.
 */
const recipe: Recipe = {
  v: 1,
  id: 'C002-2',
  name: 'Paint shop',
  w: 8,
  d: 8,
  paint: {
    wall: 'white',
    awning: 'blue',
    sign: 'yellow',
    accent: 'coral',
    door: 'navy',
    wood: 'leaf',
    metal: 'steel',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 8, of: 'paving' } },
    { p: 'block', at: [0.75, 0, 1.1], o: { w: 5.5, d: 5.25, h: 3.75, top: 'paving' } },
    { p: 'roof_kerb', at: [0.75, 3.75, 1.1], o: { w: 5.5, d: 5.25 } },
    { p: 'paint_tin', at: [-1.9, 0, -1.1], o: { r: 1.6, h: 5.25 } },
    { p: 'round_window', at: [-1.9, 1.9, -2.7], o: { r: 0.5, bars: 'none' } },

    // The front, and the colour cards.
    {
      p: 'top_light_front',
      at: [1.75, 0.1, -1.5],
      o: { w: 3.25, h: 2.75, panes: 1, door: 'left', skin: 'trim' },
    },
    { p: 'panel', at: [3, 3, -1.5], o: { w: 0.6, h: 0.6, out: 0.15, skin: 'accent' } },
    { p: 'panel', at: [2.2, 3, -1.5], o: { w: 0.6, h: 0.6, out: 0.15, skin: 'wood' } },
    { p: 'panel', at: [1.4, 3, -1.5], o: { w: 0.6, h: 0.6, out: 0.15, skin: 'metal' } },
    { p: 'panel', at: [0.6, 3, -1.5], o: { w: 0.6, h: 0.6, out: 0.15, skin: 'accent' } },

    // The sides and the back.
    { p: 'window', at: [3.5, 1, 1.1], turn: 6, o: { w: 1.25, h: 1.5 } },
    { p: 'window', at: [-2, 1, 2.4], turn: 2, o: { w: 1.25, h: 1.5 } },
    { p: 'door', at: [2, 0.1, 3.7], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'window', at: [-0.25, 1, 3.7], turn: 4, o: { w: 1.5, h: 1.25 } },
  ],
};
export default recipe;
