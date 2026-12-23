import type { Recipe } from '../kit/recipe';

/**
 * The street market: three long striped tents side by side over the stalls, and the old brick market
 * house behind them.
 */
const recipe: Recipe = {
  v: 1,
  id: 'C003',
  name: 'Street market',
  w: 16,
  d: 16,
  paint: { wall: 'brick', awning: 'red', sign: 'yellow', accent: 'tomato', door: 'teal' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'paving' } },
    {
      p: 'market_tent',
      at: [5.2, 0, -3],
      o: { w: 4.75, d: 9.25, h: 2.75, rise: 1.75, stripes: 3, skin: 'awning' },
    },
    { p: 'market_tent', at: [0, 0, -3], o: { w: 4.75, d: 9.25, h: 3.25, rise: 2, stripes: 3, skin: 'sign' } },
    {
      p: 'market_tent',
      at: [-5.2, 0, -3],
      o: { w: 4.75, d: 9.25, h: 2.75, rise: 1.75, stripes: 3, skin: 'awning' },
    },

    // Stalls under each.
    { p: 'produce', at: [5.2, 0, -6.4], o: { w: 3, d: 1.25, left: 'accent', right: 'hedge' } },
    { p: 'produce', at: [0, 0, -6.4], o: { w: 3, d: 1.25, left: 'sign', right: 'accent' } },
    { p: 'produce', at: [-5.2, 0, -6.4], o: { w: 3, d: 1.25, left: 'hedge', right: 'sign' } },
    { p: 'wares', at: [5.2, 0, -3], o: { of: 'fish', w: 3, d: 1.25 } },
    { p: 'wares', at: [0, 0, -3], o: { of: 'flowers', w: 2.5, d: 1.5 } },
    { p: 'wares', at: [-5.2, 0, -3], o: { of: 'loaves', w: 3, d: 1.25 } },

    { p: 'bunting', at: [0, 2.7, -7.65], o: { w: 10, n: 10, sag: 0.5 } },

    // The market house.
    { p: 'block', at: [0, 0, 5], o: { w: 15, d: 5, h: 4 } },
    { p: 'gable', at: [0, 4, 5], turn: 2, o: { w: 5, d: 15, rise: 2 } },
    {
      p: 'gable_roof',
      at: [0, 4, 5],
      turn: 2,
      o: { w: 5, d: 15, rise: 2, eave: 0.3, verge: 0.2, courses: 2, boards: 'none' },
    },
    { p: 'door', at: [0, 0.1, 2.5], o: { w: 2.25, h: 3, top: 'round', leaves: 2 } },
    { p: 'window', at: [5.2, 1.1, 2.5], o: { w: 1.5, h: 2, top: 'round' }, row: [2, 2.25] },
    { p: 'window', at: [-5.2, 1.1, 2.5], o: { w: 1.5, h: 2, top: 'round' }, row: [2, 2.25] },
    { p: 'window', at: [7.5, 1.1, 5], turn: 6, o: { w: 1.5, h: 2, top: 'round' } },
    { p: 'window', at: [-7.5, 1.1, 5], turn: 2, o: { w: 1.5, h: 2, top: 'round' } },
    { p: 'window', at: [2, 1.1, 7.5], turn: 4, o: { w: 1.5, h: 2 }, row: [2, 4] },
    { p: 'door', at: [-5.25, 0.1, 7.5], turn: 4, o: { w: 2, h: 2.5 } },
  ],
};
export default recipe;
