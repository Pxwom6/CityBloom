import type { Recipe } from '../kit/recipe';

/** The fish shop: the catch of the day, as long as the shop, lies along its roof on a bed of ice. */
const recipe: Recipe = {
  v: 1,
  id: 'C003-2',
  name: 'Fish shop',
  w: 8,
  d: 8,
  paint: {
    wall: 'white',
    wall_alt: 'mist',
    awning: 'blue',
    sign: 'yellow',
    accent: 'sunflower',
    metal: 'coal',
    door: 'navy',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 8, of: 'paving' } },
    { p: 'block', at: [0, 0, 1.1], o: { w: 7, d: 5.25, h: 4.25, top: 'paving' } },
    { p: 'roof_kerb', at: [0, 4.25, 1.1], o: { w: 7, d: 5.25 } },
    { p: 'block', at: [0, 4.2, 0.6], o: { w: 5.5, d: 2, h: 0.5, skin: 'trim' } },
    { p: 'again_fish', at: [0, 4.4, 0.6], o: { l: 7.75, h: 3.25 } },

    // The front.
    { p: 'top_light_front', at: [0, 0.1, -1.5], o: { w: 6, h: 2.75, panes: 2, door: 'right', skin: 'trim' } },
    { p: 'awning', at: [0, 3.7, -1.5], o: { w: 6.75, out: 1.25, drop: 0.75, stripes: 7, edge: 0.3 } },
    { p: 'wares', at: [1.6, 0, -3.1], o: { of: 'fish', w: 2.75, d: 1.1 } },

    // The sides and the back.
    { p: 'window', at: [3.5, 1, 1.1], turn: 6, o: { w: 1.5, h: 1.75 } },
    { p: 'window', at: [-3.5, 1, 1.1], turn: 2, o: { w: 1.5, h: 1.75 } },
    { p: 'door', at: [1.5, 0.1, 3.725], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'window', at: [-1, 1, 3.725], turn: 4, o: { w: 1.75, h: 1.5 } },
  ],
};
export default recipe;
