import type { Recipe } from '../kit/recipe';

/** The picture palace: a box of popcorn as big as a block, and it has burst out of the top. */
const recipe: Recipe = {
  v: 1,
  id: 'C113',
  name: 'Popcorn picture palace',
  w: 24,
  d: 24,
  paint: {
    wall: 'white',
    wall_alt: 'cream',
    awning: 'red',
    sign: 'yellow',
    accent: 'sunflower',
    door: 'navy',
    metal: 'steel',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'paving' } },
    { p: 'block', at: [0, 0, 1.5], o: { w: 19.5, d: 16.5, h: 4.5, skin: 'accent', top: 'paving' } },
    { p: 'again_popcorn', at: [0, 4.5, 1.5], o: { w: 17.5, d: 14.5, h: 14.5, lean: 1.75, n: 7, rows: 3 } },
    { p: 'shopfront', at: [0, 0.1, -6.75], o: { w: 7, h: 3.75, panes: 4, door: 'middle' } },
    { p: 'shopfront', at: [0, 0.1, -6.75], o: { w: 4.5, h: 3.5, panes: 2, door: 'none' }, row: [2, 13] },
    // The canopy over the doors, with its row of lamps, and a star for tonight's.
    { p: 'canopy', at: [0, 4.1, -6.75], o: { w: 9, out: 2.5, h: 0.75, skin: 'awning' } },
    { p: 'off_wall_shape', at: [0, 11, -7.4], o: { r: 2.75, out: 0.6, skin: 'accent' } },
    { p: 'window', at: [9.75, 0.9, 1.5], turn: 6, o: { w: 2.5, h: 2.5, frame: 'flat' }, row: [3, 5] },
    { p: 'window', at: [-9.75, 0.9, 1.5], turn: 2, o: { w: 2.5, h: 2.5, frame: 'flat' }, row: [3, 5] },
    { p: 'door', at: [-5, 0.1, 9.75], turn: 4, o: { w: 2, h: 2.75, leaves: 2 } },
    { p: 'roll_door', at: [3, 0.05, 9.75], turn: 4, o: { w: 4, h: 3.25, ribs: 3 } },
    { p: 'planter', at: [0, 0, -10.5], o: { w: 4, d: 1, of: 'sign', skin: 'trim' }, row: [2, 9] },
    { p: 'tree_spot', at: [9.5, 0, -10] },
    { p: 'tree_spot', at: [-9.5, 0, -10] },
  ],
};
export default recipe;
