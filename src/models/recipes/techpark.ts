import type { Recipe } from '../kit/recipe';

/** The bubble labs: glass bubbles blown from a giant wand, settled among terraces with gardens on their roofs. */
const recipe: Recipe = {
  v: 1,
  id: 'techpark',
  name: 'Bubble-lab park',
  w: 56,
  d: 40,
  paint: {
    wall: 'ivory',
    wall_alt: 'stone',
    roof: 'verdigris',
    accent: 'plum',
    awning: 'flamingo',
    sign: 'sunflower',
    door: 'verdigris',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'move_field', at: [0, 0, 0], o: { w: 56, d: 40, up: 0.05, of: 'grass' } },
    { p: 'ground', at: [-9, 0, -14], o: { w: 5, d: 12, of: 'paving', layer: 1 } },
    { p: 'ground', at: [2, 0, -8.5], o: { w: 44, d: 3, of: 'paving', layer: 1 } },

    {
      p: 'move_bubble',
      at: [-9, 0, 3],
      o: { r: 9.5, cut: 0.5, sides: 14, rows: 6, tint: 'awning' },
    },
    {
      p: 'move_bubble',
      at: [-22, 0, 9],
      o: { r: 5, cut: 0.5, sides: 10, rows: 4, tint: 'sign' },
    },
    {
      p: 'move_bubble',
      at: [4, 0, 12.5],
      o: { r: 6, cut: 0.5, sides: 12, rows: 5, tint: 'awning' },
    },
    { p: 'porch', at: [-9, 0, -5.25], o: { w: 4, h: 3.25, out: 2.5 } },
    { p: 'door', at: [-9, 0.1, -5.25], o: { w: 2.25, h: 3, leaves: 2, glass: 'full' } },

    // The terraces, green on top.
    { p: 'block', at: [16.5, 0, 3], o: { w: 19, d: 15, h: 4, corner: 'round', r: 5, top: 'grass' } },
    { p: 'block', at: [18.5, 4, 5], o: { w: 14, d: 10, h: 4, corner: 'round', r: 4, top: 'grass' } },
    { p: 'ribbon', at: [16.5, 1.25, -4.5], o: { w: 8, h: 2, runs: 3, frame: 'flat', role: 'shop_glass' } },
    {
      p: 'ribbon',
      at: [16.5, 1.25, 10.5],
      turn: 4,
      o: { w: 8, h: 2, runs: 3, frame: 'flat', role: 'shop_glass' },
    },
    {
      p: 'ribbon',
      at: [26, 1.25, 3],
      turn: 6,
      o: { w: 5, h: 2, runs: 2, frame: 'flat', role: 'shop_glass' },
    },
    { p: 'ribbon', at: [18.5, 5.25, 0], o: { w: 5.5, h: 2, runs: 2, frame: 'flat', role: 'shop_glass' } },
    {
      p: 'ribbon',
      at: [18.5, 5.25, 10],
      turn: 4,
      o: { w: 5.5, h: 2, runs: 2, frame: 'flat', role: 'shop_glass' },
    },
    {
      p: 'move_bubble',
      at: [19, 8, 5.5],
      o: { r: 3.25, cut: 0.4, sides: 10, rows: 4, tint: 'sign' },
    },

    { p: 'move_bubble_wand', at: [19.5, 0.1, -12.5], o: { h: 13, blown: 6 } },
    { p: 'civ_pond', at: [-21.5, 0, -8], o: { w: 9, d: 8, path: 0.75, pads: 2 } },
    { p: 'civ_flag', at: [-4, 0.1, -17.5], o: { h: 8, w: 2.25 } },
    { p: 'flower_bed', at: [-9, 0.1, -16], o: { w: 4, d: 3 }, row: [2, 11] },
    { p: 'hedge', at: [0, 0.1, 18.75], o: { w: 24, h: 1.25 }, row: [2, 26] },
    { p: 'tree_spot', at: [4, 0.1, -14] },
    { p: 'tree_spot', at: [25.5, 0.1, -7] },
    { p: 'tree_spot', at: [-25, 0.1, -16.5] },
    { p: 'tree_spot', at: [-15, 0.1, 16] },
  ],
};
export default recipe;
