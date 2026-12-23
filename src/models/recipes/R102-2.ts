import type { Recipe } from '../kit/recipe';

/** The chest of drawers: a great chest on legs whose drawers are flats, some of them pulled out into balconies. */
const recipe: Recipe = {
  v: 1,
  id: 'R102-2',
  name: 'Chest-of-drawers flats',
  w: 16,
  d: 16,
  paint: {
    wall: 'apricot',
    wall_alt: 'cream',
    accent: 'teal',
    sign: 'marigold',
    metal: 'gunmetal',
    door: 'teal',
    wood: 'walnut',
    awning: 'red',
    trim: 'snow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16 } },
    { p: 'ground', at: [0, 0, -4], o: { w: 14, d: 8, of: 'paving', layer: 1 } },
    { p: 'hedge', at: [0, 0, -7.6], o: { w: 5, d: 0.5, h: 0.75 }, row: [2, 10] },

    // The legs with a glass hall between them, the case, and its top.
    { p: 'block', at: [0, 0, -3.5], o: { w: 1.25, d: 1.25, h: 2.75, skin: 'wood' }, row: [2, 12.5] },
    { p: 'block', at: [0, 0, 4.5], o: { w: 1.25, d: 1.25, h: 2.75, skin: 'wood' }, row: [2, 12.5] },
    { p: 'block', at: [0, 0, 0.75], o: { w: 10, d: 7, h: 2.75, skin: 'wall_alt' } },
    { p: 'window', at: [3, 0.3, -2.75], o: { w: 1.5, h: 2.1, frame: 'thin' }, row: [2, 1.75] },
    { p: 'window', at: [-3, 0.3, -2.75], o: { w: 1.5, h: 2.1, frame: 'thin' }, row: [2, 1.75] },
    { p: 'door', at: [0, 0.1, -2.75], o: { w: 2, h: 2.25, glass: 'light', leaves: 2 } },
    { p: 'block', at: [0, 2.75, 0.5], o: { w: 14, d: 9.5, h: 12 } },
    { p: 'block', at: [0, 14.75, 0.5], o: { w: 15.25, d: 10.75, h: 0.6, skin: 'wood', top: 'wood' } },

    // Three long drawers and two short ones, as a chest has them.
    { p: 'flat_drawer', at: [0, 2.95, -4.25], o: { w: 13.25, out: 0, panes: 5 } },
    { p: 'flat_drawer', at: [0, 5.9, -4.25], o: { w: 13.25, out: 2, spill: 'flowers' } },
    { p: 'flat_drawer', at: [0, 8.85, -4.25], o: { w: 13.25, out: 0, panes: 5 } },
    { p: 'flat_drawer', at: [3.4, 11.8, -4.25], o: { w: 6.5, out: 0, panes: 2, knobs: 1 } },
    { p: 'flat_drawer', at: [-3.4, 11.8, -4.25], o: { w: 6.5, out: 1.5, knobs: 1, spill: 'blanket' } },

    // What stands on every chest: a plant in a pot, and some books.
    { p: 'flat_tree', at: [4, 15.35, 0.5], o: { shape: 'broad', r: 2.25, h: 4.5, trunk: 1, tub: 'accent' } },
    { p: 'block', at: [-4, 15.35, 0.5], o: { w: 4.5, d: 2, h: 0.75, skin: 'accent' } },
    { p: 'block', at: [-3.7, 16.1, 0.4], o: { w: 4, d: 2, h: 0.6, skin: 'sign' } },
    { p: 'block', at: [-4.2, 16.7, 0.6], o: { w: 4.25, d: 1.75, h: 0.7, skin: 'wall_alt' } },

    {
      p: 'window',
      at: [7, 3.85, 0.5],
      turn: 6,
      o: { w: 1, h: 1.6, frame: 'thin' },
      row: [2, 4],
      up: [4, 2.95],
    },
    {
      p: 'window',
      at: [-7, 3.85, 0.5],
      turn: 2,
      o: { w: 1, h: 1.6, frame: 'thin' },
      row: [2, 4],
      up: [4, 2.95],
    },
    {
      p: 'window',
      at: [0, 3.85, 5.25],
      turn: 4,
      o: { w: 1.75, h: 1.6, frame: 'thin' },
      row: [4, 3.25],
      up: [4, 2.95],
    },
    { p: 'door', at: [0, 0.1, 4.25], turn: 4, o: { w: 2, h: 2.25, leaves: 2 } },
    { p: 'tree_spot', at: [5.5, 0, 6.75] },
  ],
};
export default recipe;
