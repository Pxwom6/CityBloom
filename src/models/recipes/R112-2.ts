import type { Recipe } from '../kit/recipe';

/** The pile of teacups: three great cups of flats, one on another's saucer, a handle to each side, and the top one full. */
const recipe: Recipe = {
  v: 1,
  id: 'R112-2',
  name: 'Pile of teacups',
  w: 16,
  d: 16,
  paint: {
    wall: 'mint',
    wall_alt: 'rose',
    accent: 'sunflower',
    roof: 'terracotta',
    door: 'coral',
    awning: 'red',
    sign: 'yellow',
    wood: 'walnut',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16 } },
    { p: 'ground', at: [0, 0, -7], o: { w: 3, d: 2, of: 'paving', layer: 1 } },
    { p: 'hedge', at: [0, 0, -7.5], o: { w: 5, d: 0.75, h: 0.75 }, row: [2, 9.5] },
    {
      p: 'again_latte_cup',
      at: [-0.5, 0, 0.25],
      o: { r: 5.5, h: 6.5, band: 'accent', full: false, steam: false, rows: 2 },
    },
    {
      p: 'again_latte_cup',
      at: [0.5, 6.45, 0.25],
      turn: 4,
      o: {
        r: 4.75,
        h: 5.75,
        skin: 'wall_alt',
        band: 'trim',
        full: false,
        steam: false,
        doors: false,
        rows: 2,
      },
    },
    {
      p: 'again_latte_cup',
      at: [-0.25, 12.15, 0.25],
      o: { r: 4, h: 4.5, band: 'accent', doors: false, rows: 1 },
    },
    { p: 'tree_spot', at: [6, 0, 6.8] },
    { p: 'tree_spot', at: [-6, 0, 6.8] },
  ],
};
export default recipe;
