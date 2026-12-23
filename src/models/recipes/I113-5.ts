import type { Recipe } from '../kit/recipe';

/**
 * The cheese works: the whole building is a wedge of cheese lying with its point to the road, its windows
 * the holes, a red rind round the back.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I113-5',
  name: 'Cheese works',
  w: 24,
  d: 24,
  paint: {
    wall: 'sunflower',
    wall_alt: 'marigold',
    roof: 'teal',
    accent: 'tomato',
    sign: 'marigold',
    awning: 'blue',
    door: 'tomato',
    metal: 'steel',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'asphalt' } },

    {
      p: 'fac_cheese_wedge',
      at: [0, 0, -2.25],
      o: { l: 14, h: 7.5, tip: 3.5, hole: 'wall_alt', rind: 'accent' },
    },
    { p: 'door', at: [0, 0.05, -9.65], o: { w: 2.25, h: 3.25, top: 'round', leaves: 2 } },
    { p: 'round_window', at: [0, 5.5, -9.65], o: { r: 0.9, bars: 'none' } },
    { p: 'round_window', at: [3.9, 4.5, -7.5], turn: 7, o: { r: 1.25, bars: 'none' } },
    { p: 'round_window', at: [5.8, 2.1, -5.6], turn: 7, o: { r: 0.75, bars: 'none' } },
    { p: 'round_window', at: [7.4, 5.1, -4], turn: 7, o: { r: 1.05, bars: 'none' } },
    { p: 'round_window', at: [9.6, 3, -1.8], turn: 7, o: { r: 1.4, bars: 'none' } },
    { p: 'round_window', at: [-3.7, 2.75, -7.7], turn: 1, o: { r: 1.05, bars: 'none' } },
    { p: 'round_window', at: [-5.6, 5, -5.8], turn: 1, o: { r: 1.4, bars: 'none' } },
    { p: 'round_window', at: [-7.8, 2.6, -3.6], turn: 1, o: { r: 1.05, bars: 'none' } },
    { p: 'round_window', at: [-9.9, 5.25, -1.5], turn: 1, o: { r: 0.9, bars: 'none' } },
    { p: 'dock', at: [0, 0, 5], turn: 4, o: { w: 5, out: 1.5, h: 1 } },
    { p: 'roll_door', at: [0, 1, 5], turn: 4, o: { w: 3.5, h: 3.5, ribs: 4 } },

    // The dairy yard: milk on one side, whole cheeses on the other.
    { p: 'tank', at: [9.75, 0, -9.25], o: { r: 1.5, h: 6.5, lid: 'dome', skin: 'trim', hoop: 'awning' } },
    { p: 'tank', at: [10, 0, 9.75], o: { r: 1.5, h: 5, lid: 'dome', skin: 'trim', hoop: 'awning' } },
    {
      p: 'fac_tin_stack',
      at: [-9, 0, -8.75],
      o: { n: 2, tiers: 2, r: 1.25, h: 1, skin: 'sign', band: 'accent' },
    },
    {
      p: 'fac_tin_stack',
      at: [-8, 0, 9.75],
      o: { n: 3, tiers: 2, r: 1, h: 1, skin: 'sign', band: 'accent' },
    },
    { p: 'crates', at: [5.75, 0, 10], o: { n: 5, size: 1.1 } },
  ],
};
export default recipe;
