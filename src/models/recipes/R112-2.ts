import type { Recipe, Use } from '../kit/recipe';

/** The tea-cup flats: a round-cornered block with a painted cup and saucer for every balcony, and a teapot's lid on top. */
const cup = (x: number, y: number, k: number): Use => ({
  p: 'flat_teacup',
  at: [x, y, -5],
  o: {
    r: 1.5,
    h: 1.25,
    skin: k % 2 ? 'trim' : 'accent',
    stripe: k % 2 ? 'accent' : 'trim',
    handle: x > 0 ? 'left' : 'right',
  },
});
const recipe: Recipe = {
  v: 1,
  id: 'R112-2',
  name: 'Tea-cup flats',
  w: 16,
  d: 16,
  paint: {
    wall: 'mint',
    wall_alt: 'cream',
    accent: 'coral',
    roof: 'terracotta',
    door: 'coral',
    awning: 'red',
    sign: 'yellow',
    metal: 'steel',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16 } },
    { p: 'ground', at: [0, 0, -6.5], o: { w: 3, d: 3, of: 'paving', layer: 1 } },
    { p: 'hedge', at: [0, 0, -7.25], o: { w: 5, d: 0.75, h: 0.75 }, row: [2, 9.5] },
    { p: 'block', at: [0, 0, 0.25], o: { w: 14, d: 10.5, corner: 'round', r: 2, h: 3.25, skin: 'wall_alt' } },
    { p: 'block', at: [0, 3.25, 0.25], o: { w: 14, d: 10.5, corner: 'round', r: 2, h: 9.5, top: 'paving' } },
    { p: 'dome', at: [0, 12.75, 0.25], o: { r: 3, h: 1.75, sides: 10 } },
    { p: 'dome', at: [0, 14.25, 0.25], o: { r: 0.6, h: 0.9, sides: 6, skin: 'accent' } },
    ...[0, 1, 2].flatMap((k) => [cup(3.9, 3.7 + k * 3.1, k), cup(-3.9, 3.7 + k * 3.1, k + 1)]),
    { p: 'window', at: [0, 4.4, -5], o: { w: 1.75, h: 1.75, top: 'round' }, up: [3, 3.1] },
    { p: 'door', at: [0, 0.1, -5], o: { w: 2, h: 2.75, top: 'round', glass: 'light', leaves: 2 } },
    { p: 'round_window', at: [0, 1.75, -5], o: { r: 0.9 }, row: [2, 7.75] },
    {
      p: 'window',
      at: [7, 1, 0.25],
      turn: 6,
      o: { w: 1.5, h: 1.6, frame: 'flat' },
      row: [2, 3.5],
      up: [4, 3.1],
    },
    {
      p: 'window',
      at: [-7, 1, 0.25],
      turn: 2,
      o: { w: 1.5, h: 1.6, frame: 'flat' },
      row: [2, 3.5],
      up: [4, 3.1],
    },
    {
      p: 'window',
      at: [0, 1, 5.5],
      turn: 4,
      o: { w: 1.75, h: 1.6, frame: 'thin' },
      row: [3, 3.5],
      up: [4, 3.1],
    },
    { p: 'tree_spot', at: [5, 0, 6.8] },
  ],
};
export default recipe;
