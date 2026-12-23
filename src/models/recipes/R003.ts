import type { Recipe } from '../kit/recipe';

/** The windmill home: a miller’s cottage leaning on its mill, whose sails you see from streets away. */
const recipe: Recipe = {
  v: 1,
  id: 'R003',
  name: 'Windmill home',
  w: 16,
  d: 24,
  paint: {
    wall: 'cream',
    wall_alt: 'honey',
    roof: 'terracotta',
    accent: 'brick',
    door: 'teal',
    wood: 'walnut',
    awning: 'red',
    sign: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24 } },
    { p: 'ground', at: [3.25, 0, -8.75], o: { w: 1.5, d: 6.5, of: 'paving', layer: 1 } },
    { p: 'ground', at: [-3, 0, -8.25], o: { w: 2, d: 7.5, of: 'paving', layer: 1 } },

    // The mill.
    { p: 'taper_tower', at: [-3, 0, -2], o: { r: 2.75, h: 9, lean: 0.1, sides: 8, skin: 'wall' } },
    { p: 'turret_band', at: [-3, 0, -2], o: { r: 2.75, h: 0.75, out: 0.15, skin: 'accent' } },
    {
      p: 'hat_roof',
      at: [-3, 9, -2],
      o: { w: 3.75, d: 3.75, corner: 'cut', r: 1, rise: 2.25, eave: 0.35, courses: 3 },
    },
    { p: 'sails', at: [-3, 8.1, -3.95], o: { r: 5, wide: 1.25 } },
    { p: 'door', at: [-3, 0.1, -4.75], o: { w: 1.5, h: 2.5, top: 'round' } },
    { p: 'taper_window', at: [-3, 4, -4.35], o: { w: 1, h: 1.25 } },
    { p: 'taper_window', at: [-5.35, 4, -2], turn: 2, o: { w: 1, h: 1.25 } },
    { p: 'taper_window', at: [-5.7, 0.9, -2], turn: 2, o: { w: 1, h: 1.25 } },
    { p: 'taper_window', at: [-3, 4, 0.35], turn: 4, o: { w: 1, h: 1.25 } },

    // The cottage.
    { p: 'block', at: [3.25, 0, -1.5], o: { w: 7.5, d: 6, h: 3, skin: 'wall_alt' } },
    {
      p: 'band',
      at: [3.25, 0, -1.5],
      o: { w: 7.5, d: 6, style: 'plinth', h: 0.5, out: 0.12, skin: 'accent' },
    },
    {
      p: 'house_roof',
      at: [3.25, 3, -1.5],
      turn: 2,
      o: { w: 6, d: 7.5, rise: 3, eave: 0.4, courses: 3, ends: 'wall_alt' },
    },
    { p: 'porch', at: [3.25, 0, -4.5], o: { w: 2.25, out: 1.25, h: 2.5 } },
    { p: 'door', at: [3.25, 0.25, -4.5], o: { w: 1.25, h: 2.25 } },
    { p: 'window', at: [5.5, 0.9, -4.5], o: { w: 1.25, h: 1.5, bars: 'cross' } },
    { p: 'window', at: [1, 0.9, -4.5], o: { w: 1.25, h: 1.5, bars: 'cross' } },
    { p: 'dormer', at: [5.25, 3.75, -3.95], o: { w: 1.75, h: 1.25, d: 2, skin: 'wall_alt' } },
    { p: 'window', at: [7, 0.9, -1.5], turn: 6, o: { w: 1.25, h: 1.5 }, row: [2, 2.5] },
    { p: 'round_window', at: [7, 4.25, -1.5], turn: 6, o: { r: 0.6 } },
    { p: 'window', at: [3.25, 0.9, 1.5], turn: 4, o: { w: 1.25, h: 1.5 }, row: [3, 2.25] },
    { p: 'chimney', at: [5.75, 4, 0], o: { w: 0.75, d: 1, h: 3.25 } },

    // Sacks, a pond and a garden.
    { p: 'heap', at: [-6.4, 0, -5.5], o: { w: 1.75, d: 1.5, h: 1, skin: 'wood' } },
    { p: 'ground', at: [-3.5, 0, 6.5], o: { w: 6, d: 4, of: 'paving', layer: 1 } },
    { p: 'ground', at: [-3.5, 0, 6.5], o: { w: 5, d: 3, of: 'water', layer: 2 } },
    { p: 'hedge', at: [5, 0, -11.55], o: { w: 5.5, d: 0.75, h: 0.75 } },
    { p: 'hedge', at: [-6.5, 0, -11.55], o: { w: 2.5, d: 0.75, h: 0.75 } },
    { p: 'washing', at: [4.25, 0, 5.5], o: { w: 5, n: 5 } },
    { p: 'tree_spot', at: [5.5, 0, 9.5] },
    { p: 'tree_spot', at: [-6, 0, 10] },
  ],
};
export default recipe;
