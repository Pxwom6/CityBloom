import type { Recipe } from '../kit/recipe';

/**
 * The candle maker: the chimney is a candle in its holder, wax running down it, and its flame burns by night.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I001-2',
  name: 'Candle maker',
  w: 16,
  d: 16,
  paint: {
    wall: 'apricot',
    wall_alt: 'blush',
    roof: 'pine',
    accent: 'navy',
    awning: 'red',
    sign: 'yellow',
    door: 'plum',
    metal: 'coal',
    shop_glass: 'sunflower',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'paving' } },
    { p: 'block', at: [2.25, 0, 1], o: { w: 9.5, d: 11, h: 4 } },
    { p: 'band', at: [2.25, 0, 1], o: { w: 9.5, d: 11, style: 'plinth', h: 0.75, skin: 'trim' } },
    {
      p: 'hat_roof',
      at: [2.25, 4, 1],
      o: { style: 'bell', w: 9.5, d: 11, rise: 3.75, eave: 0.6, courses: 3 },
    },
    { p: 'window', at: [5.15, 1, -4.5], o: { w: 1.5, h: 2.25, top: 'round', bars: 'cross' } },
    { p: 'window', at: [-0.65, 1, -4.5], o: { w: 1.5, h: 2.25, top: 'round', bars: 'cross' } },
    { p: 'door', at: [2.25, 0.05, -4.5], o: { w: 1.75, h: 3, top: 'round' } },
    { p: 'window', at: [7, 1, 1], turn: 6, o: { w: 1.5, h: 2.25 }, row: [3, 3.25] },
    { p: 'window', at: [-2.5, 1, 4.25], turn: 2, o: { w: 1.5, h: 2.25, top: 'round', bars: 'cross' } },
    { p: 'roll_door', at: [4, 0.05, 6.5], turn: 4, o: { w: 3, h: 2.75, ribs: 4 } },
    { p: 'window', at: [0, 1, 6.5], turn: 4, o: { w: 1.5, h: 2.25 } },
    // The chimney.
    { p: 'work_candle', at: [-4.85, 0, -1.5], turn: 7, o: { r: 1.4, h: 9, drip: 4, skin: 'awning' } },
    // Candles set out to cool.
    {
      p: 'work_candle',
      at: [-6, 0, -6.4],
      o: { r: 0.5, h: 1.75, drip: 0, saucer: false, smokes: false, skin: 'wall_alt' },
    },
    {
      p: 'work_candle',
      at: [-4.5, 0, -6.4],
      o: { r: 0.5, h: 2.5, drip: 0, saucer: false, smokes: false, skin: 'sign' },
    },
    {
      p: 'work_candle',
      at: [-3, 0, -6.4],
      o: { r: 0.5, h: 1.25, drip: 0, saucer: false, smokes: false, skin: 'wall_alt' },
    },
    { p: 'crates', at: [-5, 0, 5], o: { n: 3, size: 1.25 } },
  ],
};
export default recipe;
