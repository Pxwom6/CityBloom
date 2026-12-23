import type { Recipe } from '../kit/recipe';

/** The tea-cosy cottage: white walls under a thick straw thatch, pulled down over its ears like a tea cosy. */
const recipe: Recipe = {
  v: 1,
  id: 'R011',
  name: 'Tea-cosy cottage',
  w: 8,
  d: 16,
  paint: {
    wall: 'ivory',
    wall_alt: 'cream',
    roof: 'terracotta',
    accent: 'brick',
    door: 'plum',
    wood: 'oak',
    awning: 'red',
    sign: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 16 } },
    { p: 'ground', at: [0, 0, -5.4], o: { w: 1.25, d: 5.25, of: 'paving', layer: 1 } },
    { p: 'hedge', at: [2.5, 0, -7.55], o: { w: 2.75, d: 0.75, h: 0.75 } },
    { p: 'hedge', at: [-2.5, 0, -7.55], o: { w: 2.75, d: 0.75, h: 0.75 } },

    // The house and its cosy.
    { p: 'block', at: [0, 0, 0.25], o: { w: 5.5, d: 6, h: 2.75 } },
    {
      p: 'hat_roof',
      at: [0, 2.6, 0.25],
      o: {
        style: 'cosy',
        w: 5.5,
        d: 6,
        corner: 'cut',
        r: 0.75,
        rise: 3,
        eave: 0.65,
        thick: 0.45,
        courses: 0,
      },
    },
    { p: 'dormer', at: [0, 3.35, -2.95], o: { w: 2, h: 1, d: 2, style: 'lean', top: 'arch' } },
    { p: 'chimney', at: [1.6, 3.5, 1.5], o: { w: 1, d: 1, h: 3.25, pots: 1 } },

    // The front, with flowers either side of the door.
    { p: 'door', at: [0, 0.1, -2.75], o: { w: 1.25, h: 2.25, top: 'round' } },
    { p: 'window', at: [1.75, 0.8, -2.75], o: { w: 1.25, h: 1.25, bars: 'cross', shutters: true } },
    { p: 'window', at: [-1.75, 0.8, -2.75], o: { w: 1.25, h: 1.25, bars: 'cross', shutters: true } },
    { p: 'flower_bed', at: [1.85, 0, -3.35], o: { w: 2, d: 0.75 } },
    { p: 'flower_bed', at: [-1.85, 0, -3.35], o: { w: 2, d: 0.75 } },

    { p: 'window', at: [2.75, 0.8, 0.25], turn: 6, o: { w: 1.25, h: 1.25 }, row: [2, 2.75] },
    { p: 'window', at: [-2.75, 0.8, 0.25], turn: 2, o: { w: 1.25, h: 1.25 }, row: [2, 2.75] },
    { p: 'door', at: [1.25, 0.1, 3.25], turn: 4, o: { w: 1.25, h: 2.25, glass: 'none' } },
    { p: 'window', at: [-1.25, 0.8, 3.25], turn: 4, o: { w: 1.25, h: 1.25 } },
    { p: 'tree_spot', at: [2.4, 0, 6.5] },
  ],
};
export default recipe;
