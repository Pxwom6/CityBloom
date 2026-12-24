import type { Recipe } from '../kit/recipe';

/** The treasure chest: an antique shop in a sea chest with its lid thrown back, gold and gems heaped to the brim. */
const recipe: Recipe = {
  v: 1,
  id: 'C023-2',
  name: 'Antique shop',
  w: 8,
  d: 8,
  paint: { wood: 'walnut', metal: 'sunflower', awning: 'red', sign: 'yellow', accent: 'lemon', door: 'teal' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 8, of: 'paving' } },
    { p: 'again_chest', at: [0, 0, -0.45], o: { w: 7, d: 5, h: 3.75 } },
    { p: 'door', at: [0, 0.05, -2.95], o: { w: 1.5, h: 2.75, top: 'round', glass: 'light' } },
    {
      p: 'top_light_front',
      at: [0, 0.5, -2.95],
      o: { w: 1.75, h: 2.25, panes: 1, door: 'none', skin: 'trim', base: 0 },
      row: [2, 3.4],
    },
    { p: 'window', at: [3.5, 1, -0.45], turn: 6, o: { w: 1.5, h: 1.5 } },
    { p: 'window', at: [-3.5, 1, -0.45], turn: 2, o: { w: 1.5, h: 1.5 } },
    { p: 'door', at: [1.25, 0.05, 2.05], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'window', at: [-1.25, 1, 2.05], turn: 4, o: { w: 1.5, h: 1.5 } },
    { p: 'parasol', at: [2.9, 0, -3], o: { r: 0.9, skin: 'awning' } },
  ],
};
export default recipe;
