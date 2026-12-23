import type { Recipe } from '../kit/recipe';

/**
 * The soap works: a bath stands on its roof, and the bubbles have got out.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I212-3',
  name: 'Soap works',
  w: 24,
  d: 24,
  paint: {
    wall: 'periwinkle',
    wall_alt: 'white',
    roof: 'slate',
    accent: 'marigold',
    awning: 'flamingo',
    sign: 'yellow',
    door: 'navy',
    metal: 'sunflower',
    wood: 'oak',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'asphalt' } },

    { p: 'block', at: [0, 0, -0.5], o: { w: 21, d: 16.5, h: 6, corner: 'cut', r: 1.5 } },
    {
      p: 'band',
      at: [0, 0, -0.5],
      o: { w: 21, d: 16.5, corner: 'cut', r: 1.5, style: 'plinth', h: 0.9, out: 0.15 },
    },
    { p: 'parapet', at: [0, 6, -0.5], o: { w: 21, d: 16.5, corner: 'cut', r: 1.5, h: 0.5 } },
    { p: 'tech_bubble_bath', at: [0, 6.05, -0.75], o: { l: 18, d: 10.5, h: 6, foam: 22 } },
    { p: 'civ_duck', at: [-4.75, 13.4, -1], turn: 1, o: { s: 2.75, skin: 'metal', beak: 'accent' } },

    { p: 'window', at: [5.5, 1.75, -8.75], o: { w: 2.5, h: 2.75, frame: 'deep' }, row: [2, 3.5] },
    { p: 'door', at: [0.75, 0.05, -8.75], o: { w: 2.25, h: 3, leaves: 2, glass: 'full' } },
    { p: 'roll_door', at: [-5, 0.05, -8.75], o: { w: 4.5, h: 4.25, ribs: 5 } },
    { p: 'window', at: [10.5, 1.75, -0.5], turn: 6, o: { w: 2.5, h: 2.75, frame: 'deep' }, row: [4, 3.4] },
    { p: 'window', at: [-10.5, 1.75, -0.5], turn: 2, o: { w: 2.5, h: 2.75, frame: 'deep' }, row: [4, 3.4] },
    { p: 'dock', at: [4, 0, 7.75], turn: 4, o: { w: 9.5, out: 1.5, h: 1 } },
    { p: 'roll_door', at: [4, 1, 7.75], turn: 4, o: { w: 3, h: 3.25, ribs: 4 }, row: [2, 4.25] },
    { p: 'window', at: [-5, 1.75, 7.75], turn: 4, o: { w: 2.5, h: 2.75, frame: 'deep' }, row: [2, 3.5] },

    // Bars of soap.
    { p: 'fac_plank_stack', at: [-8, 0, 10.4], o: { w: 3, d: 1.75, n: 3, thick: 0.6, skin: 'awning' } },
  ],
};
export default recipe;
