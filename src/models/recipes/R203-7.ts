import type { Recipe } from '../kit/recipe';

/**
 * Round corners and a long pale line under every row of windows, as on a liner; two terraces with hedges at the top,
 * the upper one in a colour of its own, and a water tank under a hat. Broader and lower than its neighbours, so that a
 * row of towers has steps in it.
 */
const recipe: Recipe = {
  v: 1,
  id: 'R203-7',
  name: 'Rounded terraces',
  w: 16,
  d: 24,
  paint: {
    wall: 'mint',
    wall_alt: 'periwinkle',
    accent: 'tomato',
    roof: 'terracotta',
    awning: 'red',
    door: 'navy',
    wood: 'oak',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -9.75], o: { w: 7, d: 4.5, of: 'paving', layer: 1 } },

    {
      p: 'tow_floors',
      at: [0, 0, 0.75],
      o: {
        plan: 'round',
        r: 3,
        w: 14.5,
        d: 16.5,
        floors: 1,
        storey: 4.25,
        win: 2.25,
        high: 2.25,
        sill: 0.85,
        apart: 4,
        on: 'sides',
        frame: 'none',
        bars: 'middle',
        skin: 'trim',
      },
    },
    {
      p: 'shopfront',
      at: [0, 0.1, -7.5],
      o: { w: 7, h: 3, panes: 3, door: 'middle', base: 0.25, skin: 'door' },
    },
    { p: 'awning', at: [0, 3.2, -7.5], o: { w: 7.5 } },
    { p: 'window', at: [0, 0.9, 9], turn: 4, o: { w: 2.25, h: 2.25, frame: 'flat' }, row: [2, 4] },

    {
      p: 'tow_floors',
      at: [0, 4.25, 0.75],
      o: { plan: 'round', r: 3, w: 14, d: 16, floors: 16, storey: 3.25, win: 1.75, high: 1.75, sill: 0.85, apart: 2.3, frame: 'floor', edge: 'hedge', cornice: 0.6 }, // prettier-ignore
    },
    {
      p: 'tow_floors',
      at: [0, 56.25, 1.5],
      o: { plan: 'round', r: 2.5, w: 10.5, d: 11.5, floors: 3, storey: 3.25, win: 1.75, high: 1.75, sill: 0.85, apart: 2.3, frame: 'floor', edge: 'hedge', cornice: 0.6, skin: 'wall_alt' }, // prettier-ignore
    },
    { p: 'water_tank', at: [0, 66, 1.5], o: {} },
    { p: 'parasol', at: [-5.6, 56.25, -5] },
    { p: 'parasol', at: [5.6, 56.25, -5] },

    { p: 'hedge', at: [5.75, 0, -11.25], o: { w: 4, h: 0.75 } },
    { p: 'hedge', at: [-5.75, 0, -11.25], o: { w: 4, h: 0.75 } },
    { p: 'tree_spot', at: [5.5, 0, 10.75] },
    { p: 'tree_spot', at: [-5.5, 0, 10.75] },
  ],
};
export default recipe;
