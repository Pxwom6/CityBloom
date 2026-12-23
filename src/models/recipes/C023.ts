import type { Recipe } from '../kit/recipe';

/**
 * The food hall: a long glass vault on stone walls, a great arch to go in by, stalls either side of it.
 */
const recipe: Recipe = {
  v: 1,
  id: 'C023',
  name: 'Food hall',
  w: 16,
  d: 16,
  paint: {
    wall: 'ivory',
    wall_alt: 'white',
    awning: 'green',
    sign: 'yellow',
    accent: 'sunflower',
    door: 'teal',
    glass: 'shopglass',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'paving' } },
    { p: 'block', at: [0, 0, 1.25], o: { w: 14.5, d: 12.5, h: 4.25, top: 'grass' } },
    { p: 'roof_kerb', at: [0, 4.25, 1.25], o: { w: 14.5, d: 12.5 } },
    { p: 'block', at: [0, 4.25, 1.25], o: { w: 8, d: 12.25, h: 0.5, skin: 'trim' } },
    { p: 'glass_vault', at: [0, 4.75, 1.25], o: { w: 8, d: 12.25, h: 3.75, bays: 4 } },

    // The front: the arch, a shop each side of it.
    { p: 'grand_arch', at: [0, 0.1, -5], o: { w: 4.25, h: 3.75, wide: 0.75, out: 0.75 } },
    { p: 'arched_shop', at: [0, 0.1, -5], o: { w: 4.25, h: 3.75, board: 0 } },
    { p: 'top_light_front', at: [5, 0.1, -5], o: { w: 3.75, h: 2.75, panes: 2, door: 'none', skin: 'trim' } },
    {
      p: 'top_light_front',
      at: [-5, 0.1, -5],
      o: { w: 3.75, h: 2.75, panes: 2, door: 'none', skin: 'trim' },
    },
    { p: 'awning', at: [5, 3.5, -5], o: { w: 4, out: 1.5, drop: 0.75, stripes: 5, edge: 0.3 } },
    { p: 'awning', at: [-5, 3.5, -5], o: { w: 4, out: 1.5, drop: 0.75, stripes: 5, edge: 0.3 } },
    { p: 'produce', at: [5, 0, -6.7], o: { w: 3, d: 1.1, left: 'accent', right: 'hedge' } },
    { p: 'wares', at: [-5, 0, -6.7], o: { of: 'flowers', w: 2.5, d: 1.1 } },

    // The sides and the back.
    { p: 'window', at: [7.25, 0.9, 1.25], turn: 6, o: { w: 2, h: 2.75, top: 'round' }, row: [3, 3.75] },
    { p: 'window', at: [-7.25, 0.9, 1.25], turn: 2, o: { w: 2, h: 2.75, top: 'round' }, row: [3, 3.75] },
    { p: 'door', at: [0, 0.1, 7.5], turn: 4, o: { w: 2.5, h: 3, leaves: 2 } },
    { p: 'window', at: [4.5, 0.9, 7.5], turn: 4, o: { w: 1.75, h: 2 }, row: [2, 2.75] },
    { p: 'window', at: [-4.5, 0.9, 7.5], turn: 4, o: { w: 1.75, h: 2 }, row: [2, 2.75] },
  ],
};
export default recipe;
