import type { Recipe } from '../kit/recipe';

/** The crown of gables: a big brick store with a zigzag of white-edged gables standing up all the way round its roof. */
const recipe: Recipe = {
  v: 1,
  id: 'C103',
  name: 'Crown-of-gables store',
  w: 24,
  d: 24,
  paint: {
    wall: 'redbrick',
    wall_alt: 'cream',
    roof: 'slate',
    accent: 'pine',
    awning: 'green',
    sign: 'yellow',
    door: 'pine',
    metal: 'steel',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'paving' } },
    { p: 'block', at: [0, 0, 0], o: { w: 22.5, d: 20.5, h: 4.25, skin: 'wall_alt' } },
    {
      p: 'shopfront',
      at: [0, 0.1, -10.25],
      o: { w: 6.5, h: 3.25, panes: 3, door: 'none', skin: 'accent' },
      row: [2, 14.8],
    },
    {
      p: 'door',
      at: [0, 0.1, -10.25],
      o: { w: 2.25, h: 3.25, top: 'round', glass: 'full', leaves: 2 },
      row: [2, 3],
    },
    { p: 'awning', at: [0, 4.05, -10.35], o: { w: 6.5, out: 1.5, stripes: 7, edge: 0.3 }, row: [3, 7.4] },

    // Three storeys of tall windows, a pier between each gable's own.
    { p: 'block', at: [0, 4.25, 0], o: { w: 22.5, d: 20.5, h: 13.25, top: 'paving' } },
    {
      p: 'pier',
      at: [0, 4.25, -10.25],
      o: { w: 0.75, h: 14, out: 0.35, top: 'flat', skin: 'trim' },
      row: [4, 7.25],
    },
    {
      p: 'hs_grand_window',
      at: [0, 5, -10.25],
      o: { w: 4.5, h: 10.5, storeys: 3, across: 3, top: 'arch', band: 0.7, floors: 'accent' },
      row: [3, 7.25],
    },
    { p: 'round_window', at: [0, 17.6, -10.25], o: { r: 1 }, row: [3, 7.25] },

    // The crown.
    { p: 'hs_crest', at: [0, 17.5, -10], o: { w: 7.25, h: 3.5, base: 0.75, shape: 'peak' }, row: [3, 7.25] },
    { p: 'hs_crest', at: [0, 17.5, 10], o: { w: 7.25, h: 3.5, base: 0.75, shape: 'peak' }, row: [3, 7.25] },
    {
      p: 'hs_crest',
      at: [11, 17.5, 0],
      turn: 2,
      o: { w: 6.75, h: 3.5, base: 0.75, shape: 'peak' },
      row: [3, 6.75],
    },
    {
      p: 'hs_crest',
      at: [-11, 17.5, 0],
      turn: 2,
      o: { w: 6.75, h: 3.5, base: 0.75, shape: 'peak' },
      row: [3, 6.75],
    },
    { p: 'skylight', at: [0, 17.5, 0], o: { w: 4, d: 4, h: 1.5 }, row: [3, 5] },
    { p: 'air_unit', at: [6, 17.5, 6], o: { w: 2.5, d: 1.75 } },

    // The sides and the back.
    {
      p: 'window',
      at: [11.25, 5.25, 0],
      turn: 6,
      o: { w: 2.25, h: 2.25, frame: 'flat' },
      row: [3, 6.75],
      up: [3, 3.75],
    },
    {
      p: 'window',
      at: [-11.25, 5.25, 0],
      turn: 2,
      o: { w: 2.25, h: 2.25, frame: 'flat' },
      row: [3, 6.75],
      up: [3, 3.75],
    },
    { p: 'window', at: [11.25, 0.75, 0], turn: 6, o: { w: 4, h: 2.5, frame: 'flat' }, row: [3, 6.75] },
    { p: 'window', at: [-11.25, 0.75, 0], turn: 2, o: { w: 4, h: 2.5, frame: 'flat' }, row: [3, 6.75] },
    {
      p: 'window',
      at: [0, 5.25, 10.25],
      turn: 4,
      o: { w: 2.25, h: 2.25, frame: 'flat' },
      row: [3, 7.25],
      up: [3, 3.75],
    },
    { p: 'roll_door', at: [0, 0.05, 10.25], turn: 4, o: { w: 4, h: 3, ribs: 3 }, row: [2, 9] },
    { p: 'door', at: [0, 0.1, 10.25], turn: 4, o: { w: 1.25, h: 2.25 } },
  ],
};
export default recipe;
