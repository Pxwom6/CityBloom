import type { Recipe } from '../kit/recipe';

/**
 * The kettle maker: a kettle on the boil on the hot plate of the roof, steam coming out of its spout.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I003-3',
  name: 'Kettle maker',
  w: 16,
  d: 16,
  paint: {
    wall: 'ivory',
    wall_alt: 'stone',
    roof: 'slate',
    accent: 'tomato',
    awning: 'blue',
    sign: 'yellow',
    door: 'navy',
    metal: 'coal',
    wood: 'walnut',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'paving' } },
    { p: 'block', at: [0, 0, 0.5], o: { w: 14.5, d: 12.5, corner: 'round', r: 2.5, h: 4.75, top: 'metal' } },
    {
      p: 'band',
      at: [0, 0, 0.5],
      o: { w: 14.5, d: 12.5, corner: 'round', r: 2.5, style: 'plinth', h: 0.75, skin: 'metal' },
    },
    {
      p: 'band',
      at: [0, 4.25, 0.5],
      o: { w: 14.5, d: 12.5, corner: 'round', r: 2.5, style: 'cornice', h: 0.75, out: 0.4 },
    },
    { p: 'turret', at: [0.5, 4.75, 0.5], o: { r: 4.25, h: 0.5, sides: 12, skin: 'accent' } },
    { p: 'work_giant_kettle', at: [0.5, 5.25, 0.5], o: { r: 3.75 } },
    { p: 'shopfront', at: [2.25, 0, -5.75], o: { w: 5, h: 3.25, panes: 2, door: 'left' } },
    { p: 'awning', at: [2.25, 3.9, -5.75], o: { w: 5.25, out: 1.25, stripes: 5, points: false } },
    { p: 'roll_door', at: [-2.75, 0.05, -5.75], o: { w: 3, h: 3, ribs: 4 } },
    { p: 'window', at: [7.25, 1.4, 0.5], turn: 6, o: { w: 1.75, h: 1.75, bars: 'cross' }, row: [3, 2.75] },
    { p: 'window', at: [-7.25, 1.4, 0.5], turn: 2, o: { w: 1.75, h: 1.75, bars: 'cross' }, row: [3, 2.75] },
    { p: 'roll_door', at: [2, 0.05, 6.75], turn: 4, o: { w: 3.5, h: 3.25, ribs: 4 } },
    { p: 'window', at: [-2.5, 1.4, 6.75], turn: 4, o: { w: 2, h: 1.75, bars: 'cross' } },
    { p: 'crates', at: [-5.25, 0, -6.75], o: { n: 3, size: 0.9 } },
  ],
};
export default recipe;
