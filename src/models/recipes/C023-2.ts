import type { Recipe } from '../kit/recipe';

/**
 * The tea house: two flared roofs one on another, a round moon window over the door, lanterns lit at the
 * corners.
 */
const recipe: Recipe = {
  v: 1,
  id: 'C023-2',
  name: 'Tea house',
  w: 8,
  d: 8,
  paint: {
    wall: 'ivory',
    wall_alt: 'white',
    roof: 'teal',
    awning: 'red',
    sign: 'yellow',
    accent: 'tomato',
    door: 'tomato',
    wood: 'walnut',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 8, of: 'paving' } },
    { p: 'block', at: [0, 0, 0.4], o: { w: 5.75, d: 5.25, h: 3.25 } },
    {
      p: 'hip_roof',
      at: [0, 3.25, 0.4],
      o: { w: 5.75, d: 5.25, style: 'mansard', lean: 1.2, rise: 0.9, eave: 0.9, courses: 2 },
    },
    { p: 'block', at: [0, 4, 0.4], o: { w: 3.25, d: 3.25, h: 2.25 } },
    {
      p: 'hip_roof',
      at: [0, 6.25, 0.4],
      o: { w: 3.25, d: 3.25, style: 'bell', rise: 1.75, eave: 0.9, courses: 2 },
    },

    // The front.
    {
      p: 'pier',
      at: [0, 0, -2.2],
      o: { w: 0.3, h: 3.25, out: 0.15, top: 'between', skin: 'accent' },
      row: [2, 5.7],
    },
    {
      p: 'pier',
      at: [0, 0, -2.2],
      o: { w: 0.3, h: 3.25, out: 0.15, top: 'between', skin: 'accent' },
      row: [2, 2.1],
    },
    { p: 'door', at: [0, 0.1, -2.2], o: { w: 1.75, h: 2.5, leaves: 2, glass: 'full' } },
    { p: 'arched_shop', at: [2, 0.1, -2.2], o: { w: 1.5, h: 2.5, skin: 'accent' } },
    { p: 'arched_shop', at: [-2, 0.1, -2.2], o: { w: 1.5, h: 2.5, skin: 'accent' } },
    { p: 'round_window', at: [0, 5.5, -1.2], o: { r: 0.6 } },
    { p: 'shop_lantern', at: [3.2, 2.05, -2.7], o: { r: 0.6 } },
    { p: 'shop_lantern', at: [-3.2, 2.05, -2.7], o: { r: 0.6 } },
    { p: 'parasol', at: [2.8, 0, -3], o: { r: 0.9, skin: 'awning' } },
    { p: 'planter', at: [-2.8, 0, -3.2], o: { w: 1.5, d: 0.75, skin: 'wood', tall: 0.75 } },

    // The sides and the back.
    { p: 'window', at: [2.85, 0.8, 0.4], turn: 6, o: { w: 1.25, h: 1.75, bars: 'cross' }, row: [2, 2.25] },
    { p: 'window', at: [-2.85, 0.8, 0.4], turn: 2, o: { w: 1.25, h: 1.75, bars: 'cross' }, row: [2, 2.25] },
    { p: 'window', at: [1.6, 4.6, 0.4], turn: 6, o: { w: 1.25, h: 1.25 } },
    { p: 'window', at: [-1.6, 4.6, 0.4], turn: 2, o: { w: 1.25, h: 1.25 } },
    { p: 'door', at: [1.25, 0.1, 3], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'window', at: [-1.25, 0.9, 3], turn: 4, o: { w: 1.25, h: 1.5 } },
  ],
};
export default recipe;
