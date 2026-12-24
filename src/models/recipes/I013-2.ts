import type { Recipe } from '../kit/recipe';

/**
 * The water mill: a wheel as tall as the walls turns in its stream, and grinds the flour.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I013-2',
  name: 'Water mill',
  w: 16,
  d: 16,
  paint: {
    wall: 'ivory',
    wall_alt: 'stone',
    roof: 'terracotta',
    accent: 'tomato',
    awning: 'blue',
    sign: 'yellow',
    door: 'teal',
    metal: 'steel',
    wood: 'oak',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16 } },
    { p: 'ground', at: [-5.25, 0, 0], o: { w: 3.25, d: 16, of: 'water', layer: 1 } },
    { p: 'ground', at: [2.75, 0, -6.25], o: { w: 9, d: 3, of: 'paving', layer: 1 } },
    // The mill.
    { p: 'block', at: [2.25, 0, 1], o: { w: 10, d: 11, h: 6.5 } },
    {
      p: 'band',
      at: [2.25, 0, 1],
      o: { w: 10, d: 11, style: 'plinth', h: 0.75, out: 0.2, skin: 'wall_alt' },
    },
    {
      p: 'house_roof',
      at: [2.25, 6.5, 1],
      o: { w: 10, d: 11, rise: 4.25, eave: 0.4, verge: 0.4, courses: 3 },
    },
    {
      p: 'work_water_wheel',
      at: [-2.75, 0, 0.5],
      turn: 2,
      o: { r: 3.75, wide: 1.75, paddles: 10, seen: true },
    },
    { p: 'door', at: [0.25, 0.05, -4.5], o: { w: 1.75, h: 2.75, top: 'round' } },
    { p: 'window', at: [3.9, 1.25, -4.5], o: { w: 1.5, h: 1.75, bars: 'cross' }, row: [2, 2.9] },
    { p: 'window', at: [2.25, 4.1, -4.5], o: { w: 1.5, h: 1.5 }, row: [2, 5.5] },
    { p: 'barn_door', at: [2.25, 6.25, -4.5], o: { w: 2.25, h: 2.5 } },
    { p: 'hs_hoist', at: [2.25, 9.1, -4.5] },
    { p: 'window', at: [7.25, 1.25, 1], turn: 6, o: { w: 1.5, h: 1.75, bars: 'cross' }, row: [3, 3.25] },
    { p: 'window', at: [7.25, 4.1, 1], turn: 6, o: { w: 1.5, h: 1.5 }, row: [3, 3.25] },
    { p: 'barn_door', at: [2.25, 0.05, 6.5], turn: 4, o: { w: 3, h: 3.25 } },
    { p: 'window', at: [2.25, 7, 6.5], turn: 4, o: { w: 1.5, h: 1.75 } },
    { p: 'window', at: [2.25, 4.1, 6.5], turn: 4, o: { w: 1.5, h: 1.5 }, row: [3, 3] },
    { p: 'crates', at: [6.25, 0, -5.75], o: { n: 3, size: 1 } },
    { p: 'hedge', at: [-7.4, 0, 0], o: { w: 1, d: 14, h: 0.75 } },
  ],
};
export default recipe;
