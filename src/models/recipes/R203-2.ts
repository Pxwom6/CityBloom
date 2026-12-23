import type { Recipe } from '../kit/recipe';

/** The letter blocks: five wooden blocks from a toy box, stacked by somebody small, each with a letter that shines at night. */
const recipe: Recipe = {
  v: 1,
  id: 'R203-2',
  name: 'Letter-block tower',
  w: 16,
  d: 24,
  paint: {
    wall: 'honey',
    wall_alt: 'lagoon',
    accent: 'tomato',
    awning: 'blue',
    sign: 'yellow',
    door: 'plum',
    shop_glass: 'paper',
    roof: 'terracotta',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -9.5], o: { w: 6, d: 5, of: 'paving', layer: 1 } },
    {
      p: 'tow_floors',
      at: [0, 0, 0],
      o: {
        w: 12,
        d: 14,
        floors: 1,
        storey: 4,
        win: 2.25,
        high: 2.25,
        sill: 0.85,
        apart: 4.25,
        on: 'sides',
        frame: 'none',
        bars: 'middle',
        skin: 'trim',
      },
    },
    {
      p: 'shopfront',
      at: [0, 0.1, -7],
      o: { w: 5.5, h: 3.25, panes: 2, door: 'middle', base: 0.25, skin: 'door' },
    },
    { p: 'awning', at: [0, 3.8, -7.1], o: { w: 6, out: 1.75, drop: 0.75, stripes: 5, edge: 0.4 } },
    { p: 'window', at: [0, 0.9, -7], o: { w: 1.75, h: 2.25 }, row: [2, 9] },
    { p: 'window', at: [0, 0.9, 7], turn: 4, o: { w: 2, h: 2 }, row: [3, 3.5] },
    { p: 'again_letter_block', at: [0, 4, 0], o: { w: 14, d: 16, h: 15, sign: 'A' } },
    {
      p: 'again_letter_block',
      at: [0, 19, 0],
      o: { w: 13, d: 14, h: 15, sign: 'B', skin: 'wall_alt', twist: 0.25 },
    },
    {
      p: 'again_letter_block',
      at: [-0.5, 34, 0.5],
      o: { w: 13, d: 14, h: 15, sign: 'C', skin: 'accent', twist: -0.15 },
    },
    { p: 'again_letter_block', at: [0.5, 49, 0], o: { w: 12.5, d: 13, h: 14, sign: 'star', twist: 0.2 } },
    {
      p: 'again_letter_block',
      at: [-0.25, 63, 0],
      o: { w: 11.5, d: 12, h: 12, sign: 'heart', skin: 'wall_alt', twist: -0.25 },
    },
    { p: 'hat_roof', at: [-0.25, 75, 0], turn: 0, o: { w: 9, d: 9, rise: 6, eave: 0.25, courses: 0 } },
    { p: 'hedge', at: [0, 0, -11.25], o: { w: 4, h: 0.75 }, row: [2, 11] },
    { p: 'tree_spot', at: [-5, 0, 10] },
    { p: 'tree_spot', at: [5, 0, 10] },
  ],
};
export default recipe;
