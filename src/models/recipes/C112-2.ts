import type { Recipe } from '../kit/recipe';

/** The archway office: a tall arch right through the middle to the yard behind, a great window and a gable over it. */
const recipe: Recipe = {
  v: 1,
  id: 'C112-2',
  name: 'Archway office',
  w: 16,
  d: 16,
  paint: {
    wall: 'periwinkle',
    wall_alt: 'cream',
    accent: 'brick',
    awning: 'red',
    door: 'tomato',
    metal: 'verdigris',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'paving' } },

    // Two pale feet, and the way through between them.
    { p: 'block', at: [5, 0, 0], o: { w: 5, d: 12.5, h: 8, skin: 'wall_alt' } },
    { p: 'block', at: [-5, 0, 0], o: { w: 5, d: 12.5, h: 8, skin: 'wall_alt' } },
    { p: 'arcade', at: [0, 2, -5.75], o: { w: 5.25, h: 6, out: 0.75, n: 1, pier: 0.5, skin: 'wall_alt' } },
    {
      p: 'arcade',
      at: [0, 2, 5.5],
      turn: 4,
      o: { w: 5.25, h: 6, out: 0.75, n: 1, pier: 0.5, skin: 'wall_alt' },
    },
    { p: 'window', at: [2.5, 0.75, 0], turn: 2, o: { w: 2, h: 2.5, frame: 'flat' }, row: [2, 4], up: [2, 4] },
    {
      p: 'window',
      at: [-2.5, 0.75, 0],
      turn: 6,
      o: { w: 2, h: 2.5, frame: 'flat' },
      row: [2, 4],
      up: [2, 4],
    },
    {
      p: 'shopfront',
      at: [0, 0.1, -6.25],
      o: { w: 4, h: 3.25, panes: 2, door: 'none', skin: 'trim' },
      row: [2, 10],
    },
    { p: 'awning', at: [0, 4.05, -6.35], o: { w: 4.25, out: 1.25, stripes: 5, edge: 0.3 }, row: [2, 10] },

    // Two storeys over it.
    { p: 'block', at: [0, 8, 0], o: { w: 15, d: 12.5, h: 6.5, top: 'paving' } },
    { p: 'hs_front_ledge', at: [0, 7.8, -6.25], o: { w: 15.5, h: 0.4, out: 0.35 } },
    {
      p: 'hs_grand_window',
      at: [0, 8.75, -6.25],
      o: { w: 4.25, h: 4.75, storeys: 2, across: 3, top: 'arch', band: 0.5, floors: 'accent' },
    },
    { p: 'window', at: [4.85, 5.85, -6.25], o: { w: 1.5, h: 2 }, row: [2, 2.6], up: [3, 3] },
    { p: 'window', at: [-4.85, 5.85, -6.25], o: { w: 1.5, h: 2 }, row: [2, 2.6], up: [3, 3] },
    { p: 'hs_rim', at: [0, 14, 0], o: { w: 15, d: 12.5, h: 1, out: 0.4 } },
    // The gable over the arch, and a window to the passage on every floor.
    { p: 'hs_crest', at: [0, 14.5, -6], o: { w: 5.5, h: 2, base: 0.75, shape: 'peak' } },
    { p: 'round_window', at: [0, 15.75, -6.25], o: { r: 0.5, bars: 'none' } },
    { p: 'planter', at: [0, 14.5, 4.9], o: { w: 7, d: 0.75, skin: 'trim' } },
    { p: 'parasol', at: [0, 14.5, 2.5], o: { r: 1 } },
    { p: 'air_unit', at: [4, 14.55, 2.5], o: { w: 2, d: 1.5 } },
    { p: 'skylight', at: [-4, 14.55, 1], o: { w: 3, d: 2, h: 1 } },

    // The sides and the back.
    {
      p: 'window',
      at: [7.5, 5.85, 0],
      turn: 6,
      o: { w: 1.5, h: 2, frame: 'flat' },
      row: [3, 3.75],
      up: [3, 3],
    },
    {
      p: 'window',
      at: [-7.5, 5.85, 0],
      turn: 2,
      o: { w: 1.5, h: 2, frame: 'flat' },
      row: [3, 3.75],
      up: [3, 3],
    },
    { p: 'window', at: [7.5, 0.75, 0], turn: 6, o: { w: 2, h: 2.5, frame: 'flat' }, row: [2, 5] },
    { p: 'window', at: [-7.5, 0.75, 0], turn: 2, o: { w: 2, h: 2.5, frame: 'flat' }, row: [2, 5] },
    {
      p: 'window',
      at: [0, 8.85, 6.25],
      turn: 4,
      o: { w: 1.5, h: 2, frame: 'flat' },
      row: [4, 3.5],
      up: [2, 3],
    },
    { p: 'window', at: [0, 5, 6.25], turn: 4, o: { w: 1.5, h: 2, frame: 'flat' }, row: [2, 10] },
    { p: 'door', at: [5, 0.1, 6.25], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'window', at: [-5, 0.9, 6.25], turn: 4, o: { w: 1.5, h: 1.75, frame: 'flat' } },
  ],
};
export default recipe;
