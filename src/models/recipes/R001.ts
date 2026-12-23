import type { Recipe } from '../kit/recipe';

/** The loaf cottage: a little house under a round roof, like a loaf of bread, with a round-headed door in its crust. */
const recipe: Recipe = {
  v: 1,
  id: 'R001',
  name: 'Loaf cottage',
  w: 8,
  d: 16,
  paint: {
    wall: 'honey',
    wall_alt: 'cream',
    roof: 'terracotta',
    accent: 'brick',
    door: 'teal',
    awning: 'red',
    sign: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 16 } },
    { p: 'ground', at: [0, 0, -5.5], o: { w: 1.25, d: 5, of: 'paving', layer: 1 } },
    { p: 'hedge', at: [2.5, 0, -7.55], o: { w: 2.75, d: 0.75, h: 0.75 } },
    { p: 'hedge', at: [-2.5, 0, -7.55], o: { w: 2.75, d: 0.75, h: 0.75 } },

    // The house under its crust.
    { p: 'block', at: [0, 0, 0.5], o: { w: 5.5, d: 7, h: 2 } },
    { p: 'band', at: [0, 0, 0.5], o: { w: 5.5, d: 7, style: 'plinth', h: 0.5, out: 0.12, skin: 'accent' } },
    {
      p: 'house_roof',
      at: [0, 2, 0.5],
      o: { shape: 'arch', w: 5.5, d: 7, rise: 2.75, verge: 0.35, courses: 3 },
    },
    { p: 'chimney', at: [1.5, 3, 2.25], o: { w: 0.75, d: 0.75, h: 2.75 } },

    // The front.
    { p: 'door', at: [0, 0.1, -3], o: { w: 1.25, h: 2.25, top: 'round' } },
    { p: 'window', at: [1.75, 0.85, -3], o: { w: 1.25, h: 1.25, bars: 'cross' } },
    { p: 'window', at: [-1.75, 0.85, -3], o: { w: 1.25, h: 1.25, bars: 'cross' } },
    { p: 'flower_box', at: [1.75, 0.5, -3], o: { w: 1.5, flowers: 'awning' } },
    { p: 'flower_box', at: [-1.75, 0.5, -3], o: { w: 1.5, flowers: 'sign' } },
    { p: 'round_window', at: [0, 3.55, -3], o: { r: 0.6 } },

    // The sides, the back and its washing.
    { p: 'window', at: [2.75, 0.65, 0.5], turn: 6, o: { w: 1.25, h: 1.25 }, row: [2, 3] },
    { p: 'window', at: [-2.75, 0.65, 0.5], turn: 2, o: { w: 1.25, h: 1.25 }, row: [2, 3] },
    { p: 'door', at: [1.25, 0.1, 4], turn: 4, o: { w: 1.25, h: 2.25, glass: 'none' } },
    { p: 'window', at: [-1.25, 1, 4], turn: 4, o: { w: 1.25, h: 1.25 } },
    { p: 'washing', at: [-1, 0, 6.25], o: { w: 4, n: 4 } },
    { p: 'tree_spot', at: [2.75, 0, 6.75] },
  ],
};
export default recipe;
