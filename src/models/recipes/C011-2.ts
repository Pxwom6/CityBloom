import type { Recipe } from '../kit/recipe';

/**
 * The corner café: its door is in the cut corner, a steaming cup and saucer stands on the roof over it, and
 * the tables are out.
 */
const recipe: Recipe = {
  v: 1,
  id: 'C011-2',
  name: 'Corner café',
  w: 8,
  d: 8,
  paint: {
    wall: 'pistachio',
    awning: 'green',
    sign: 'yellow',
    accent: 'tomato',
    door: 'teal',
    wood: 'walnut',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 8, of: 'paving' } },
    {
      p: 'block',
      at: [0, 0, 1.1],
      o: { w: 7, d: 5.25, h: 3.75, top: 'paving', corner: 'cut', which: 'front-right', r: 2.25 },
    },
    {
      p: 'band',
      at: [0, 3.35, 1.1],
      o: { w: 7, d: 5.25, corner: 'cut', which: 'front-right', r: 2.25, style: 'cornice', h: 0.5, out: 0.25 },
    },
    { p: 'giant_cup', at: [-1.2, 3.85, 0.4], o: { size: 3 } },

    // The door on the corner, a big window each side of it.
    { p: 'door', at: [-2.4, 0.1, -0.4], turn: 1, o: { w: 1.75, h: 2.75, glass: 'full' } },
    {
      p: 'top_light_front',
      at: [1.25, 0.1, -1.5],
      o: { w: 4, h: 2.75, panes: 2, door: 'none', skin: 'trim' },
    },
    {
      p: 'top_light_front',
      at: [-3.5, 0.1, 2.25],
      turn: 2,
      o: { w: 3, h: 2.75, panes: 1, door: 'none', skin: 'trim' },
    },
    { p: 'parasol', at: [2.7, 0, -2.85], o: { r: 1, skin: 'awning' } },

    // The side and the back.
    { p: 'window', at: [3.5, 1, 1.1], turn: 6, o: { w: 2.25, h: 1.5 } },
    { p: 'door', at: [1.75, 0.1, 3.7], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'window', at: [-1, 1, 3.7], turn: 4, o: { w: 1.5, h: 1.25 } },
  ],
};
export default recipe;
