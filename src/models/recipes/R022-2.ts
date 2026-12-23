import type { Recipe } from '../kit/recipe';

/** The perfect doll’s house: every window with its twin, a chimney at each end and a door exactly in the middle. */
const recipe: Recipe = {
  v: 1,
  id: 'R022-2',
  name: 'Perfect doll’s house',
  w: 8,
  d: 16,
  paint: {
    wall: 'rose',
    wall_alt: 'white',
    roof: 'slate',
    accent: 'concrete',
    door: 'navy',
    wood: 'walnut',
    awning: 'blue',
    sign: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 16 } },
    { p: 'ground', at: [0, 0, -5.75], o: { w: 1.5, d: 4.5, of: 'paving', layer: 1 } },
    { p: 'hedge', at: [2.6, 0, -7.55], o: { w: 2.5, d: 0.75, h: 0.75 } },
    { p: 'hedge', at: [-2.6, 0, -7.55], o: { w: 2.5, d: 0.75, h: 0.75 } },
    { p: 'topiary', at: [1.6, 0, -4.4], o: { r: 0.5, h: 2 } },
    { p: 'topiary', at: [-1.6, 0, -4.4], o: { r: 0.5, h: 2 } },

    { p: 'block', at: [0, 0, 0.25], o: { w: 6.25, d: 6.75, h: 6 } },
    {
      p: 'band',
      at: [0, 0, 0.25],
      o: { w: 6.25, d: 6.75, style: 'plinth', h: 0.6, out: 0.12, skin: 'accent' },
    },
    { p: 'band', at: [0, 5.65, 0.25], o: { w: 6.25, d: 6.75, style: 'cornice', h: 0.35, out: 0.25 } },
    { p: 'hat_roof', at: [0, 6, 0.25], o: { w: 6.25, d: 6.75, rise: 2.5, eave: 0.3, courses: 3 } },
    { p: 'chimney', at: [2.6, 6, 0.25], o: { w: 0.75, d: 1.25, h: 3.25, pots: 0, skin: 'wall' } },
    { p: 'chimney', at: [-2.6, 6, 0.25], o: { w: 0.75, d: 1.25, h: 3.25, pots: 0, skin: 'wall' } },

    // The front: corners edged in stone, everything in pairs.
    {
      p: 'pier',
      at: [0, 0.6, -3.125],
      o: { w: 0.5, h: 5, out: 0.1, top: 'between', skin: 'trim' },
      row: [2, 5.75],
    },
    { p: 'porch', at: [0, 0, -3.125], o: { w: 2, out: 0.75, h: 2.6, step: 0.25, stairs: 1 } },
    { p: 'door', at: [0, 0.25, -3.125], o: { w: 1.25, h: 2.25, glass: 'over' } },
    { p: 'window', at: [0, 1, -3.125], o: { w: 1.25, h: 1.75, bars: 'cross' }, row: [2, 3.9] },
    { p: 'window', at: [0, 3.7, -3.125], o: { w: 1.25, h: 1.75, bars: 'cross' }, row: [3, 1.95] },
    { p: 'dormer', at: [1.4, 6.75, -2.6], o: { w: 1.5, h: 1, d: 1.75, skin: 'trim' } },
    { p: 'dormer', at: [-1.4, 6.75, -2.6], o: { w: 1.5, h: 1, d: 1.75, skin: 'trim' } },

    { p: 'window', at: [3.125, 1, 0.25], turn: 6, o: { w: 1.25, h: 1.75 }, row: [2, 3], up: [2, 2.7] },
    { p: 'window', at: [-3.125, 1, 0.25], turn: 2, o: { w: 1.25, h: 1.75 }, row: [2, 3], up: [2, 2.7] },
    { p: 'door', at: [0, 0.1, 3.625], turn: 4, o: { w: 2, h: 2.5, leaves: 2, glass: 'full' } },
    { p: 'window', at: [0, 3.7, 3.625], turn: 4, o: { w: 1.25, h: 1.75 }, row: [2, 3] },
    { p: 'tree_spot', at: [2.25, 0, 6.25] },
  ],
};
export default recipe;
