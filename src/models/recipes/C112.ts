import type { Recipe } from '../kit/recipe';

/** The telephone exchange: an old telephone with a dial, its receiver across the roof and a lamp in every hole. */
const recipe: Recipe = {
  v: 1,
  id: 'C112',
  name: 'Telephone exchange',
  w: 16,
  d: 24,
  paint: {
    wall: 'white',
    wall_alt: 'cream',
    accent: 'navy',
    awning: 'red',
    sign: 'yellow',
    door: 'navy',
    metal: 'steel',
    trim: 'snow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'paving' } },
    { p: 'block', at: [0, 0, 0.5], o: { w: 14.5, d: 18.5, h: 4.25, skin: 'wall_alt', top: 'paving' } },
    { p: 'shopfront', at: [0, 0.1, -8.75], o: { w: 5.5, h: 3.5, panes: 3, door: 'middle', skin: 'accent' } },
    {
      p: 'shopfront',
      at: [0, 0.1, -8.75],
      o: { w: 3.75, h: 3.5, panes: 2, door: 'none', skin: 'accent' },
      row: [2, 9.8],
    },
    { p: 'again_telephone', at: [0, 4.25, 0.5], o: { w: 10.75, d: 16.5, h: 10.5, rows: 3 } },
    { p: 'window', at: [7.25, 0.75, 0.5], turn: 6, o: { w: 2.5, h: 2.5, frame: 'flat' }, row: [3, 5] },
    { p: 'window', at: [-7.25, 0.75, 0.5], turn: 2, o: { w: 2.5, h: 2.5, frame: 'flat' }, row: [3, 5] },
    { p: 'door', at: [-3, 0.1, 9.75], turn: 4, o: { w: 1.25, h: 2.5 } },
    { p: 'roll_door', at: [2, 0.05, 9.75], turn: 4, o: { w: 3, h: 2.75, ribs: 2 } },
    { p: 'tree_spot', at: [6, 0, -10.4] },
    { p: 'tree_spot', at: [-6, 0, -10.4] },
  ],
};
export default recipe;
