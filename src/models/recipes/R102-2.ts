import type { Recipe } from '../kit/recipe';

/** The bird-box flats: a tall wooden box under a steep roof, and whoever lives behind the round hole looking out. */
const recipe: Recipe = {
  v: 1,
  id: 'R102-2',
  name: 'Bird-box flats',
  w: 16,
  d: 16,
  paint: {
    wall: 'honey',
    wall_alt: 'cream',
    roof: 'terracotta',
    accent: 'sunflower',
    door: 'teal',
    awning: 'blue',
    sign: 'yellow',
    wood: 'larch',
    metal: 'coal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16 } },
    { p: 'ground', at: [0, 0, -6.75], o: { w: 2.5, d: 2.5, of: 'paving', layer: 1 } },
    { p: 'hedge', at: [0, 0, -7.25], o: { w: 5.5, d: 0.75, h: 0.75 }, row: [2, 9.25] },
    { p: 'block', at: [0, 0, 0.25], o: { w: 12, d: 10.5, h: 12.75 } },
    {
      p: 'house_roof',
      at: [0, 12.75, 0.25],
      o: { w: 12, d: 10.5, rise: 5.5, eave: 1.25, verge: 1.25, thick: 0.5, courses: 4, edge: 'trim' },
    },
    { p: 'again_bird_hole', at: [0, 7, -5], o: { r: 2, beak: 'accent' } },
    { p: 'door', at: [0, 0.1, -5], o: { w: 2.25, h: 2.75, top: 'round', glass: 'light', leaves: 2 } },
    { p: 'window', at: [0, 1, -5], o: { w: 1.75, h: 1.6, bars: 'middle' }, row: [2, 8] },
    { p: 'window', at: [0, 4.2, -5], o: { w: 1.75, h: 1.75, bars: 'middle' }, row: [4, 2.8] },
    { p: 'window', at: [0, 9.2, -5], o: { w: 1.5, h: 1.75, bars: 'middle' }, row: [2, 9] },
    {
      p: 'window',
      at: [6, 1, 0.25],
      turn: 6,
      o: { w: 2, h: 1.75, frame: 'flat' },
      row: [3, 3.25],
      up: [4, 3.1],
    },
    {
      p: 'window',
      at: [-6, 1, 0.25],
      turn: 2,
      o: { w: 2, h: 1.75, frame: 'flat' },
      row: [3, 3.25],
      up: [4, 3.1],
    },
    {
      p: 'window',
      at: [0, 1, 5.5],
      turn: 4,
      o: { w: 2, h: 1.75, frame: 'thin' },
      row: [3, 3.5],
      up: [4, 3.1],
    },
    { p: 'round_window', at: [0, 14.75, 5.5], turn: 4, o: { r: 0.9, bars: 'none' } },
    { p: 'tree_spot', at: [5.5, 0, 6.8] },
  ],
};
export default recipe;
