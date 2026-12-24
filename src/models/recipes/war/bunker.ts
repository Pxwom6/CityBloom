import type { Recipe } from '../../kit/recipe';

/** The tortoise in a helmet: a shell of plates to be safe under, lookouts round its rim. */
const recipe: Recipe = {
  v: 1,
  id: 'bunker',
  name: 'Tortoise in a helmet',
  w: 16,
  d: 16,
  paint: {
    wall: 'ivory',
    wall_alt: 'drill',
    accent: 'olive',
    awning: 'red',
    sign: 'sunflower',
    door: 'tomato',
    metal: 'coal',
    wood: 'pistachio',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'grass' } },
    { p: 'war_tortoise', at: [0, 0.05, 1.5], o: { l: 11, h: 5 } },
    { p: 'door', at: [0, 0.05, 6.85], turn: 4, o: { w: 1.5, h: 2 } },
    { p: 'civ_flag', at: [6.75, 0.05, 6.75], o: { h: 6, w: 1.75 } },
  ],
};
export default recipe;
