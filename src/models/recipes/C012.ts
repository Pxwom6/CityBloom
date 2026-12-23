import type { Recipe } from '../kit/recipe';

/**
 * The toy shop: blocks from a toy box, one on another, none of them quite straight, with a shape on every
 * side.
 */
const recipe: Recipe = {
  v: 1,
  id: 'C012',
  name: 'Toy shop',
  w: 8,
  d: 16,
  paint: { wall: 'honey', awning: 'red', sign: 'yellow', accent: 'tomato', door: 'blue' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 16, of: 'paving' } },
    { p: 'block', at: [0, 0, -1.75], o: { w: 7, d: 8.5, h: 3.5, top: 'paving' } },
    { p: 'roof_kerb', at: [0, 3.5, -1.75], o: { w: 7, d: 8.5 } },
    { p: 'toy_block', at: [0.75, 3.5, -3.5], o: { s: 3.25, skin: 'door', shape: 'window' } },
    { p: 'toy_block', at: [0.35, 6.75, -3.35], turn: 1, o: { s: 2, skin: 'accent', shape: 'star' } },
    { p: 'toy_block', at: [-1.5, 3.5, 0.6], turn: 1, o: { s: 2, skin: 'accent', shape: 'round' } },

    // The front.
    { p: 'top_light_front', at: [0, 0.1, -6], o: { w: 6, h: 2.75, panes: 2, door: 'middle', skin: 'trim' } },
    { p: 'awning', at: [0, 3.4, -6], o: { w: 7, out: 1.25, drop: 0.5, stripes: 7, edge: 0.3 } },
    { p: 'crates', at: [2.4, 0, -7.4], o: { n: 3, size: 0.75, skin: 'awning' } },

    // The sides, and the yard at the back.
    { p: 'window', at: [3.5, 1, -1.75], turn: 6, o: { w: 1.25, h: 1.5 }, row: [2, 3.5] },
    { p: 'window', at: [-3.5, 1, -1.75], turn: 2, o: { w: 1.25, h: 1.5 }, row: [2, 3.5] },
    { p: 'roll_door', at: [1.5, 0.1, 2.5], turn: 4, o: { w: 2.5, h: 2.5 } },
    { p: 'window', at: [-1.75, 1, 2.5], turn: 4, o: { w: 1.5, h: 1.25 } },
    { p: 'hedge', at: [0, 0, 7.5], o: { w: 7.75, d: 0.75, h: 1 } },
  ],
};
export default recipe;
