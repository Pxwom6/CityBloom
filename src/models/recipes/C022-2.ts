import type { Recipe } from '../kit/recipe';

/**
 * The gallery: its window is a painting in a gold frame taller than the shop.
 */
const recipe: Recipe = {
  v: 1,
  id: 'C022-2',
  name: 'Gallery',
  w: 8,
  d: 8,
  paint: { wall: 'white', awning: 'red', sign: 'yellow', accent: 'sunflower', door: 'navy' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 8, of: 'paving' } },
    { p: 'block', at: [0, 0, 1.1], o: { w: 7, d: 5.25, h: 4, top: 'paving' } },
    { p: 'roof_kerb', at: [0, 4, 1.1], o: { w: 7, d: 5.25 } },
    { p: 'skylight', at: [0, 4, 2], o: { w: 3, d: 1.75, h: 1 } },

    // The front: the painting, and the door beside it.
    { p: 'gilt_frame', at: [0.9, 0.4, -1.5], o: { w: 5, h: 4.75, wide: 0.75, out: 0.5 } },
    { p: 'picture', at: [0.9, 1.1, -1.5], o: { w: 3.75, h: 3.25 } },
    { p: 'door', at: [-2.6, 0.1, -1.5], o: { w: 1.4, h: 2.75, glass: 'full' } },
    { p: 'canopy', at: [-2.6, 2.95, -1.5], o: { w: 1.75, out: 1, h: 0.3, skin: 'accent' } },
    { p: 'planter', at: [-3.4, 0, -2.6], o: { w: 0.75, d: 0.75, skin: 'trim', tall: 1 } },

    // The sides and the back.
    { p: 'window', at: [3.5, 0.9, 1.1], turn: 6, o: { w: 1.25, h: 2.25 }, row: [2, 2.25] },
    { p: 'window', at: [-3.5, 0.9, 1.1], turn: 2, o: { w: 1.25, h: 2.25 }, row: [2, 2.25] },
    { p: 'door', at: [1.75, 0.1, 3.7], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'window', at: [-1, 1, 3.7], turn: 4, o: { w: 1.25, h: 1.5 } },
  ],
};
export default recipe;
