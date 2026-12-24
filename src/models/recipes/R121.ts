import type { Recipe } from '../kit/recipe';

/** The white crescent: one long front curving back round a garden, with piers and a railed ledge from end to end. */
const bend = { shape: 'hollow', w: 15.75, d: 9, curve: 3.5, facets: 6 } as const;
const recipe: Recipe = {
  v: 1,
  id: 'R121',
  name: 'White crescent',
  w: 16,
  d: 16,
  paint: {
    wall: 'white',
    wall_alt: 'ivory',
    trim: 'snow',
    roof: 'slate',
    accent: 'slate',
    door: 'navy',
    metal: 'coal',
    awning: 'blue',
    sign: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'paving' } },
    { p: 'ground', at: [0, 0, 6.5], o: { w: 15.5, d: 2.75, layer: 1 } },
    { p: 'flat_shape', at: [0, 0, 0.5], o: { ...bend, h: 3.5, skin: 'wall_alt' } },
    { p: 'flat_shape', at: [0, 3.5, 0.5], o: { ...bend, h: 7 } },
    {
      p: 'flat_shape_band',
      at: [0, 3.4, 0.5],
      o: { ...bend, style: 'ledge', h: 0.3, out: 0.75, round: 'front' },
    },
    { p: 'flat_shape_row', at: [0, 3.7, 0.5], o: { ...bend, of: 'railing', from: 0.65, ih: 1 } },
    {
      p: 'flat_shape_band',
      at: [0, 9.6, 0.5],
      o: { ...bend, style: 'cornice', h: 0.95, out: 0.4, round: 'front' },
    },
    { p: 'flat_rim', at: [0, 10.5, 2.25], o: { w: 15.75, d: 5.5, h: 0.75, sides: 'all but the front' } },
    {
      p: 'flat_shape_row',
      at: [0, 0.35, 0.5],
      o: { ...bend, of: 'doors', which: 'odd', n: 1, iw: 1.5, ih: 2.5 },
    },
    {
      p: 'flat_shape_row',
      at: [0, 0.7, 0.5],
      o: { ...bend, which: 'even', n: 1, iw: 1.5, ih: 2, top: 'round' },
    },
    { p: 'flat_shape_row', at: [0, 3.9, 0.5], o: { ...bend, n: 1, iw: 1.5, ih: 2.25, bars: 'middle' } },
    { p: 'flat_shape_row', at: [0, 7, 0.5], o: { ...bend, n: 1, iw: 1.25, ih: 1.6, bars: 'rail' } },
    { p: 'flat_shape_row', at: [0, 3.7, 0.5], o: { ...bend, of: 'piers', ih: 5.75, iw: 0.5 } },
    {
      p: 'window',
      at: [0, 0.9, 5],
      turn: 4,
      o: { w: 1.5, h: 1.6, frame: 'thin' },
      row: [5, 3],
      up: [3, 3.1],
    },
    { p: 'window', at: [-7.875, 1, 2.5], turn: 2, o: { w: 1.25, h: 1.6, frame: 'flat' }, up: [3, 3.1] },
    { p: 'window', at: [7.875, 1, 2.5], turn: 6, o: { w: 1.25, h: 1.6, frame: 'flat' }, up: [3, 3.1] },
    { p: 'flat_stack', at: [0, 10.5, 3.5], o: { w: 2, h: 2.5, pots: 3, skin: 'wall' }, row: [2, 9] },
    // The garden in the hollow.
    { p: 'topiary', at: [0, 0, -6.4], o: { shape: 'ball', r: 0.75, h: 2 }, row: [3, 3.5] },
    { p: 'hedge', at: [0, 0, -7.5], o: { w: 12, d: 0.75, h: 0.75 } },
    { p: 'tree_spot', at: [-5, 0, 6.6] },
    { p: 'tree_spot', at: [5, 0, 6.6] },
  ],
};
export default recipe;
