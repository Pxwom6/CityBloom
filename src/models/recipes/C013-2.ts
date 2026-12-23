import type { Recipe } from '../kit/recipe';

/**
 * The fruit shop: a tiny greengrocer behind a stepped gable, with a giant fruit on its top step, a striped
 * awning and its boxes out on the pavement.
 */
const recipe: Recipe = {
  v: 1,
  id: 'C013-2',
  name: 'Fruit shop',
  w: 8,
  d: 8,
  paint: { wall: 'honey', wall_alt: 'brick', awning: 'green', sign: 'red', accent: 'marigold', door: 'navy' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 8, of: 'paving' } },
    { p: 'block', at: [0, 0, 1.1], o: { w: 7, d: 5.25, h: 3.25, skin: 'wall_alt' } },
    { p: 'block', at: [0, 3.25, 1.1], o: { w: 7, d: 5.25, h: 2.5 } },
    { p: 'band', at: [0, 3.1, 1.1], o: { w: 7, d: 5.25, style: 'line', h: 0.3, out: 0.12 } },

    // The stepped front and the roof behind it.
    { p: 'step_gable', at: [0, 5.75, -1.25], o: { w: 7, h: 2.5, steps: 3, d: 0.5 } },
    { p: 'gable', at: [0, 5.75, 1.35], o: { w: 7, d: 4.5, rise: 2 } },
    {
      p: 'gable_roof',
      at: [0, 5.75, 1.3],
      o: { w: 7, d: 4.75, rise: 2, eave: 0.3, verge: 0.1, courses: 3, boards: 'none' },
    },
    { p: 'emblem', at: [0, 8.2, -1.25], o: { shape: 'fruit', size: 1.5 } },

    // The front.
    { p: 'shopfront', at: [0, 0.1, -1.5], o: { w: 6.25, h: 2.75, panes: 2, door: 'left', skin: 'trim' } },
    { p: 'awning', at: [0, 3.35, -1.6], o: { w: 7, out: 1.25, drop: 0.75, stripes: 7, edge: 0.3 } },
    { p: 'window', at: [0, 3.9, -1.5], o: { w: 1.25, h: 1.5 }, row: [3, 2] },
    { p: 'round_window', at: [0, 6.75, -1.5], o: { r: 0.6, bars: 'none' } },
    { p: 'produce', at: [-1.7, 0, -3], o: { w: 2, d: 1, left: 'accent', right: 'hedge' } },
    { p: 'produce', at: [0.6, 0, -3], o: { w: 2, d: 1, left: 'sign', right: 'accent' } },

    // The sides and the back.
    { p: 'window', at: [3.5, 3.9, 1.1], turn: 6, o: { w: 1.25, h: 1.5 } },
    { p: 'window', at: [-3.5, 3.9, 1.1], turn: 2, o: { w: 1.25, h: 1.5 } },
    { p: 'window', at: [0, 3.9, 3.7], turn: 4, o: { w: 1.25, h: 1.5 } },
    { p: 'door', at: [1.5, 0.1, 3.7], turn: 4, o: { w: 1.25, h: 2.25 } },
  ],
};
export default recipe;
