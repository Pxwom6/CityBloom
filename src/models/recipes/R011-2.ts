import type { Recipe } from '../kit/recipe';

/** The winter-garden cottage: a neat little house with a glasshouse for a front room, which glows at night. */
const recipe: Recipe = {
  v: 1,
  id: 'R011-2',
  name: 'Winter-garden cottage',
  w: 8,
  d: 16,
  paint: {
    wall: 'lagoon',
    wall_alt: 'cream',
    roof: 'slate',
    accent: 'brick',
    door: 'tomato',
    wood: 'oak',
    awning: 'red',
    sign: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 16 } },
    { p: 'ground', at: [-1.65, 0, -4.4], o: { w: 1.25, d: 7.25, of: 'paving', layer: 1 } },
    { p: 'hedge', at: [1.5, 0, -7.55], o: { w: 4.75, d: 0.75, h: 0.75 } },

    { p: 'block', at: [0, 0, 1.75], o: { w: 6, d: 5.25, h: 2.75 } },
    { p: 'band', at: [0, 0, 1.75], o: { w: 6, d: 5.25, style: 'plinth', h: 0.5, out: 0.12, skin: 'accent' } },
    {
      p: 'house_roof',
      at: [0, 2.75, 1.75],
      turn: 2,
      o: { w: 5.25, d: 6, rise: 2.75, eave: 0.4, courses: 3 },
    },
    { p: 'chimney', at: [-1.75, 4, 2.75], o: { w: 0.75, d: 0.75, h: 2.75 } },

    // The winter garden.
    { p: 'glasshouse', at: [1.1, 0, -2.6], o: { w: 3.25, d: 3.75, base: 0.5, h: 1.75, rise: 1.5, panes: 3 } },

    { p: 'door', at: [-1.65, 0.1, -0.875], o: { w: 1.25, h: 2.25 } },
    { p: 'canopy', at: [-1.65, 2.5, -0.875], o: { w: 1.75, out: 0.75, h: 0.2 } },
    { p: 'dormer', at: [-1.5, 3.4, -0.35], o: { w: 1.75, h: 1.25, d: 2, skin: 'wall' } },
    { p: 'window', at: [3, 0.85, 1.75], turn: 6, o: { w: 1.25, h: 1.5 }, row: [2, 2.25] },
    { p: 'window', at: [-3, 0.85, 1.75], turn: 2, o: { w: 1.25, h: 1.5 }, row: [2, 2.25] },
    { p: 'round_window', at: [3, 4, 1.75], turn: 6, o: { r: 0.5, bars: 'none' } },
    { p: 'round_window', at: [-3, 4, 1.75], turn: 2, o: { r: 0.5, bars: 'none' } },
    { p: 'window', at: [0, 0.85, 4.375], turn: 4, o: { w: 1.25, h: 1.5 }, row: [2, 3] },
    { p: 'planter', at: [-3.1, 0, -3.5], turn: 2, o: { w: 3, d: 0.75, h: 0.25, of: 'sign', tall: 0.25 } },
    { p: 'tree_spot', at: [2.4, 0, 6.5] },
  ],
};
export default recipe;
