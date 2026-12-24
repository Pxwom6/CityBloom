import type { Recipe } from '../kit/recipe';

/**
 * The bicycle maker: a bicycle for a giant, stood on the flat roof of the shop that makes the small ones.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I011-2',
  name: 'Bicycle maker',
  w: 16,
  d: 16,
  paint: {
    wall: 'periwinkle',
    wall_alt: 'white',
    roof: 'slate',
    accent: 'walnut',
    awning: 'red',
    sign: 'yellow',
    door: 'navy',
    metal: 'coal',
    wood: 'larch',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'paving' } },
    { p: 'block', at: [0, 0, 1], o: { w: 14.5, d: 12, h: 4.75 } },
    { p: 'parapet', at: [0, 4.75, 1], o: { w: 14.5, d: 12, h: 0.6 } },
    { p: 'work_bicycle', at: [-1.5, 4.8, -1.75], o: { l: 10 } },
    { p: 'shopfront', at: [2.5, 0, -5], o: { w: 7.5, h: 3.25, panes: 3, door: 'left', base: 0.5 } },
    { p: 'awning', at: [2.5, 3.75, -5], o: { w: 8, out: 1.5, stripes: 7, points: false } },
    { p: 'roll_door', at: [-4.5, 0.05, -5], o: { w: 3.75, h: 3.5, ribs: 4 } },
    { p: 'window', at: [7.25, 1.5, 1], turn: 6, o: { w: 2.25, h: 2 }, row: [2, 4.5] },
    { p: 'window', at: [-7.25, 1.5, 1], turn: 2, o: { w: 2.25, h: 2 }, row: [2, 4.5] },
    { p: 'roll_door', at: [3, 0.05, 7], turn: 4, o: { w: 4, h: 3.5, ribs: 4 } },
    { p: 'window', at: [-3, 1.5, 7], turn: 4, o: { w: 2, h: 2 }, row: [2, 3.5] },
    { p: 'skylight', at: [0, 4.8, 4.25], o: { w: 3, d: 1.75 }, row: [2, 5] },
  ],
};
export default recipe;
