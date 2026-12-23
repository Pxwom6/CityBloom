import type { Recipe } from '../kit/recipe';

/**
 * The bookshop: a brick shop under an open book, laid face down to keep its place, the ribbon hanging
 * over the front.
 */
const recipe: Recipe = {
  v: 1,
  id: 'C002-3',
  name: 'Bookshop',
  w: 8,
  d: 8,
  paint: { wall: 'brick', awning: 'blue', sign: 'yellow', accent: 'tomato', door: 'teal' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 8, of: 'paving' } },
    { p: 'block', at: [0, 0, 0.9], o: { w: 6.25, d: 5.25, h: 3.25 } },
    { p: 'book_roof', at: [0, 3.25, 0.9], o: { w: 6.25, d: 5.25, rise: 2.75, pages: 0.85, mark: 'sign' } },

    // The front, and the boxes of books outside it.
    {
      p: 'top_light_front',
      at: [0, 0.1, -1.7],
      o: { w: 5.5, h: 2.75, panes: 2, door: 'middle', skin: 'trim' },
    },
    { p: 'wares', at: [2.2, 0, -3.1], o: { of: 'books', w: 2, d: 0.9 } },
    { p: 'wares', at: [-2.2, 0, -3.1], o: { of: 'books', w: 2, d: 0.9 } },

    // The sides and the back.
    { p: 'window', at: [3.1, 1, 0.9], turn: 6, o: { w: 1.25, h: 1.5 }, row: [2, 2.25] },
    { p: 'window', at: [-3.1, 1, 0.9], turn: 2, o: { w: 1.25, h: 1.5 }, row: [2, 2.25] },
    { p: 'door', at: [1.5, 0.1, 3.5], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'window', at: [-1, 1, 3.5], turn: 4, o: { w: 1.5, h: 1.25 } },
  ],
};
export default recipe;
