import type { Recipe } from '../kit/recipe';

/** The typewriter office: its keys in steps down the front, its roller across the roof, and a letter half written. */
const recipe: Recipe = {
  v: 1,
  id: 'C122',
  name: 'Typewriter office',
  w: 16,
  d: 24,
  paint: {
    wall: 'white',
    wall_alt: 'cream',
    accent: 'teal',
    awning: 'green',
    sign: 'yellow',
    door: 'navy',
    metal: 'coal',
    roof: 'slate',
    trim: 'snow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'paving' } },
    { p: 'block', at: [0, 0, 1], o: { w: 14, d: 19, h: 4.25, skin: 'wall_alt', top: 'paving' } },
    { p: 'shopfront', at: [0, 0.1, -8.5], o: { w: 12.5, h: 3.5, panes: 4, door: 'middle', skin: 'accent' } },
    { p: 'again_typewriter', at: [0, 4.25, 1], o: { w: 13.5, d: 18, h: 9, paper: 9.5 } },
    { p: 'window', at: [7, 0.75, 1], turn: 6, o: { w: 2.5, h: 2.5, frame: 'flat' }, row: [3, 5] },
    { p: 'window', at: [-7, 0.75, 1], turn: 2, o: { w: 2.5, h: 2.5, frame: 'flat' }, row: [3, 5] },
    { p: 'door', at: [-3, 0.1, 10.5], turn: 4, o: { w: 1.25, h: 2.5 } },
    { p: 'roll_door', at: [2, 0.05, 10.5], turn: 4, o: { w: 3, h: 2.75, ribs: 2 } },
    { p: 'tree_spot', at: [6, 0, -10] },
    { p: 'tree_spot', at: [-6, 0, -10] },
  ],
};
export default recipe;
