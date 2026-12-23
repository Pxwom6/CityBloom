import type { Recipe } from '../kit/recipe';

/** The penny arcade: a jukebox four storeys tall, bands of light over its head and a record turning behind the glass. */
const recipe: Recipe = {
  v: 1,
  id: 'C121',
  name: 'Jukebox arcade',
  w: 16,
  d: 16,
  paint: {
    wall: 'honey',
    wall_alt: 'cream',
    accent: 'tomato',
    awning: 'blue',
    sign: 'yellow',
    door: 'plum',
    metal: 'coal',
    shop_glass: 'lemon',
    glass: 'glass',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'paving' } },
    { p: 'again_jukebox', at: [0, 0, 0.5], o: { w: 14, h: 15, d: 11 } },
    { p: 'door', at: [0, 0.1, -5], o: { w: 2.5, h: 3.25, top: 'round', glass: 'full', leaves: 2 } },
    { p: 'window', at: [0, 0.75, -5], o: { w: 1.75, h: 2.25, top: 'round' }, row: [2, 6] },
    { p: 'door', at: [4.9, 0.05, 6], turn: 4, o: { w: 1.5, h: 2.5 } },
    { p: 'round_window', at: [0, 11.5, 6], turn: 4, o: { r: 1.5 } },
    {
      p: 'planter',
      at: [0, 0, -6.75],
      o: { w: 1.5, d: 0.75, h: 0.5, skin: 'trim', of: 'awning' },
      row: [2, 12.5],
    },
  ],
};
export default recipe;
