import type { Recipe } from '../kit/recipe';

/**
 * The fish shop: a white shop with a wave about to break over it, portholes upstairs and the catch out on
 * ice.
 */
const recipe: Recipe = {
  v: 1,
  id: 'C003-2',
  name: 'Fish shop',
  w: 8,
  d: 8,
  paint: {
    wall: 'white',
    wall_alt: 'mist',
    awning: 'red',
    sign: 'yellow',
    accent: 'blue',
    metal: 'pool',
    door: 'navy',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 8, of: 'paving' } },
    { p: 'block', at: [0, 0, 1.1], o: { w: 6.75, d: 5.25, h: 5.75 } },
    { p: 'wave_roof', at: [0, 5.75, 1.1], o: { w: 6.75, d: 5.25, rise: 2.75, out: 0.1 } },
    { p: 'fascia', at: [0, 3.25, -1.5], o: { w: 6.75, h: 0.5, out: 0.25, skin: 'accent' } },

    // The front.
    { p: 'top_light_front', at: [0, 0.1, -1.5], o: { w: 6, h: 2.75, panes: 2, door: 'right', skin: 'trim' } },
    { p: 'awning', at: [0, 3.35, -1.5], o: { w: 6.5, out: 1.25, drop: 0.75, stripes: 7, edge: 0.3 } },
    { p: 'round_window', at: [0, 4.75, -1.5], o: { r: 0.6, bars: 'none' }, row: [3, 2] },
    { p: 'wares', at: [1.6, 0, -3.1], o: { of: 'fish', w: 2.75, d: 1.1 } },

    // The sides and the back.
    { p: 'window', at: [3.35, 0.9, 1.1], turn: 6, o: { w: 1.25, h: 1.5 }, up: [2, 3] },
    { p: 'window', at: [-3.35, 0.9, 1.1], turn: 2, o: { w: 1.25, h: 1.5 }, up: [2, 3] },
    { p: 'door', at: [1.5, 0.1, 3.7], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'window', at: [0, 3.9, 3.7], turn: 4, o: { w: 1.25, h: 1.5 } },
  ],
};
export default recipe;
