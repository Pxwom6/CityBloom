import type { Recipe } from '../kit/recipe';

/**
 * The potion lab: whatever is in the great flask is bright, bubbling over, and lit at night.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I023-2',
  name: 'Potion lab',
  w: 16,
  d: 16,
  paint: {
    wall: 'white',
    wall_alt: 'rose',
    roof: 'slate',
    accent: 'plum',
    awning: 'blue',
    sign: 'coral',
    door: 'plum',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16 } },
    { p: 'turret', at: [-3, 0, -2], o: { r: 4.5, h: 2, sides: 12, skin: 'trim' } },
    { p: 'turret_band', at: [-3, 1.6, -2], o: { r: 4.5, h: 0.5, out: 0.2, sides: 12, skin: 'accent' } },
    { p: 'work_flask', at: [-3, 2, -2], o: { r: 4, h: 9.5, full: 5 } },
    { p: 'block', at: [2, 0, 4], o: { w: 11, d: 7, h: 5, top: 'grass' } },
    { p: 'band', at: [2, 4.6, 4], o: { w: 11, d: 7, style: 'line', h: 0.75, out: 0.2 } },
    { p: 'block', at: [4.75, 0, -1.75], o: { w: 5.5, d: 5, h: 4, skin: 'wall_alt', top: 'paving' } },
    { p: 'ribbon', at: [6, 0.6, -4.25], o: { w: 2.5, h: 2.5, runs: 1, frame: 'thin', role: 'shop_glass' } },
    { p: 'door', at: [3.6, 0.05, -4.25], o: { w: 1.75, h: 2.75, glass: 'full' } },
    { p: 'ribbon', at: [7.5, 1.25, 2], turn: 6, o: { w: 10, h: 1.75, runs: 4, frame: 'thin' } },
    { p: 'ribbon', at: [4.25, 1.5, 7.5], turn: 4, o: { w: 5, h: 1.75, runs: 2, frame: 'thin' } },
    { p: 'roll_door', at: [-0.75, 0.05, 7.5], turn: 4, o: { w: 3, h: 3, ribs: 4 } },
    { p: 'solar_panel', at: [2, 5.1, 4], o: { w: 9, d: 2.25 } },
    { p: 'hedge', at: [-3, 0, -7.25], o: { w: 9, d: 1, h: 0.75 } },
    { p: 'topiary', at: [-6.25, 0, 5.75], o: { shape: 'ball', r: 0.9, h: 2, box: false } },
  ],
};
export default recipe;
