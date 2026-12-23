import type { Recipe, Use } from '../kit/recipe';

/** The twin-gabled warehouse: two tall gables side by side, loading doors up the middle of each and a hoist over them. */

const half = (x: number): Use[] => [
  { p: 'hs_hoist', at: [x, 14.1, -6.25], o: { out: 1.25, drop: 2.5, size: 0.75 } },
  { p: 'barn_door', at: [x, 5, -6.25], o: { w: 1.75, h: 2.25, skin: 'awning' }, up: [2, 3.4] },
  { p: 'round_window', at: [x, 12.4, -6.25], o: { r: 0.75 } },
  { p: 'window', at: [x, 5.1, -6.25], o: { w: 1.25, h: 1.75, top: 'arch' }, row: [2, 4.6], up: [2, 3.4] },
  {
    p: 'window',
    at: [x, 5.1, 6.25],
    turn: 4,
    o: { w: 1.25, h: 1.75, frame: 'flat' },
    row: [2, 3.5],
    up: [2, 3.4],
  },
];

const recipe: Recipe = {
  v: 1,
  id: 'C102-3',
  name: 'Twin-gabled warehouse',
  w: 16,
  d: 16,
  paint: {
    wall: 'honey',
    wall_alt: 'brick',
    roof: 'terracotta',
    accent: 'brick',
    awning: 'green',
    door: 'pine',
    wood: 'walnut',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'paving' } },
    { p: 'block', at: [0, 0, 0], o: { w: 15, d: 12.5, h: 4.25, skin: 'wall_alt' } },
    {
      p: 'shopfront',
      at: [0, 0.1, -6.25],
      o: { w: 6.5, h: 3.25, panes: 2, door: 'middle', skin: 'trim' },
      row: [2, 7.5],
    },
    { p: 'canopy', at: [0, 3.65, -6.25], o: { w: 15, out: 1.5, h: 0.5, skin: 'wood' } },
    { p: 'block', at: [0, 4.25, 0], o: { w: 15, d: 12.5, h: 7.25 } },
    {
      p: 'house_roof',
      at: [0, 11.5, 0],
      o: { w: 7.5, d: 12.5, rise: 4.25, eave: 0.2, verge: 0.3, thick: 0.25, courses: 4 },
      row: [2, 7.5],
    },
    ...half(3.75),
    ...half(-3.75),
    {
      p: 'pier',
      at: [0, 4.25, -6.25],
      o: { w: 0.5, h: 7.75, out: 0.3, top: 'flat', skin: 'trim' },
      row: [3, 7.2],
    },

    // The sides and the back.
    {
      p: 'window',
      at: [7.5, 5.1, 0],
      turn: 6,
      o: { w: 1.25, h: 1.75, frame: 'flat' },
      row: [4, 3],
      up: [2, 3.4],
    },
    {
      p: 'window',
      at: [-7.5, 5.1, 0],
      turn: 2,
      o: { w: 1.25, h: 1.75, frame: 'flat' },
      row: [4, 3],
      up: [2, 3.4],
    },
    { p: 'window', at: [7.5, 0.75, 0], turn: 6, o: { w: 2, h: 2.25, frame: 'flat' }, row: [2, 5] },
    { p: 'window', at: [-7.5, 0.75, 0], turn: 2, o: { w: 2, h: 2.25, frame: 'flat' }, row: [2, 5] },
    { p: 'roll_door', at: [3.75, 0.05, 6.25], turn: 4, o: { w: 3, h: 2.75, ribs: 3 } },
    { p: 'door', at: [-3, 0.1, 6.25], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'crates', at: [-6.5, 0, 6.9], o: { n: 3, size: 0.75 } },
    { p: 'barrels', at: [7, 0, -7], o: { n: 1 } },
  ],
};
export default recipe;
