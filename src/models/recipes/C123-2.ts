import type { Recipe } from '../kit/recipe';

/** The scent-bottle store: glass sides with cut corners, a white label, round shoulders, a gold collar and a jewel of a stopper. */
const recipe: Recipe = {
  v: 1,
  id: 'C123-2',
  name: 'Scent-bottle store',
  w: 16,
  d: 16,
  paint: {
    wall: 'white',
    wall_alt: 'blush',
    roof: 'terracotta',
    accent: 'coral',
    awning: 'red',
    sign: 'coral',
    door: 'plum',
    metal: 'sunflower',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'paving' } },
    { p: 'block', at: [0, 0, 0], o: { w: 14.5, d: 12.5, h: 15, corner: 'cut', r: 2, skin: 'wall_alt' } },
    {
      p: 'band',
      at: [0, 0, 0],
      o: { w: 14.5, d: 12.5, corner: 'cut', r: 2, style: 'plinth', h: 0.5, out: 0.25 },
    },
    {
      p: 'band',
      at: [0, 4, 0],
      o: { w: 14.5, d: 12.5, corner: 'cut', r: 2, style: 'line', h: 0.5, out: 0.25, skin: 'metal' },
    },
    {
      p: 'band',
      at: [0, 14.5, 0],
      o: { w: 14.5, d: 12.5, corner: 'cut', r: 2, style: 'cornice', h: 0.5, out: 0.3 },
    },
    {
      p: 'hs_bottle_top',
      at: [0, 15, 0],
      o: {
        w: 14.5,
        d: 12.5,
        r: 2,
        h: 4,
        neck: 1.75,
        tall: 1.25,
        stopper: 2.5,
        skin: 'wall_alt',
        top: 'sign',
      },
    },

    // The label, with a flower on it, and tall glass either side.
    { p: 'shopfront', at: [0, 0.1, -6.25], o: { w: 9.5, h: 3.5, panes: 3, door: 'middle', skin: 'trim' } },
    { p: 'panel', at: [0, 6, -6.25], o: { w: 5.25, h: 6.75, out: 0.35, skin: 'metal' } },
    { p: 'panel', at: [0, 6.25, -6.5], o: { w: 4.75, h: 6.25, out: 0.25, skin: 'trim' } },
    { p: 'emblem', at: [0, 8, -6.9], o: { shape: 'star', size: 2.75 } },
    {
      p: 'hs_grand_window',
      at: [0, 5.25, -6.25],
      o: { w: 2, h: 8.5, storeys: 3, across: 1, top: 'arch', wide: 0.3, band: 0.6, floors: 'metal' },
      row: [2, 8.1],
    },
    { p: 'window', at: [6.25, 5.75, -5.25], turn: 7, o: { w: 1.5, h: 2, frame: 'thin' }, up: [3, 3] },
    { p: 'window', at: [-6.25, 5.75, -5.25], turn: 1, o: { w: 1.5, h: 2, frame: 'thin' }, up: [3, 3] },

    // The sides and the back.
    {
      p: 'window',
      at: [7.25, 5.75, 0],
      turn: 6,
      o: { w: 1.75, h: 2, frame: 'flat' },
      row: [3, 2.75],
      up: [3, 3],
    },
    {
      p: 'window',
      at: [-7.25, 5.75, 0],
      turn: 2,
      o: { w: 1.75, h: 2, frame: 'flat' },
      row: [3, 2.75],
      up: [3, 3],
    },
    { p: 'window', at: [7.25, 0.75, 0], turn: 6, o: { w: 3, h: 2.75, frame: 'flat' }, row: [2, 4] },
    { p: 'window', at: [-7.25, 0.75, 0], turn: 2, o: { w: 3, h: 2.75, frame: 'flat' }, row: [2, 4] },
    {
      p: 'window',
      at: [0, 5.75, 6.25],
      turn: 4,
      o: { w: 1.75, h: 2, frame: 'flat' },
      row: [3, 3.25],
      up: [3, 3],
    },
    { p: 'door', at: [2.5, 0.1, 6.25], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'roll_door', at: [-2, 0.05, 6.25], turn: 4, o: { w: 3, h: 2.75, ribs: 3 } },
    { p: 'topiary', at: [0, 0, -7.1], o: { shape: 'ball', r: 0.5, h: 1.75 }, row: [2, 11] },
  ],
};
export default recipe;
