import type { Recipe } from '../kit/recipe';

/** Broad shoulders: a slim tower that spreads on slanting struts into a wide top under an old pitched roof. */
const body = { win: 2, high: 1.75, sill: 0.7, piers: 'trim', frame: 'none' };

const recipe: Recipe = {
  v: 1,
  id: 'R222-2',
  name: 'Broad shoulders',
  w: 16,
  d: 24,
  paint: { wall: 'honey', accent: 'terracotta', roof: 'terracotta', awning: 'red', door: 'navy' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -9.5], o: { w: 6, d: 5, of: 'paving', layer: 1 } },

    {
      p: 'tow_floors',
      at: [0, 0, 0.5],
      o: {
        w: 11,
        d: 14,
        floors: 1,
        storey: 5,
        win: 2,
        high: 3,
        sill: 0.75,
        apart: 3.5,
        on: 'not_front',
        skin: 'trim',
        bars: 'cross',
        cornice: 0.6,
      },
    },
    { p: 'grand_arch', at: [0, 0, -6.5], o: { w: 3, h: 4 } },
    { p: 'door', at: [0, 0.1, -6.5], o: { w: 2.5, h: 3.5, leaves: 2, glass: 'full', top: 'arch' } },
    { p: 'window', at: [3.9, 0.75, -6.5], o: { w: 1.75, h: 3, bars: 'cross' } },
    { p: 'window', at: [-3.9, 0.75, -6.5], o: { w: 1.75, h: 3, bars: 'cross' } },

    { p: 'tow_floors', at: [0, 5, 0.5], o: { ...body, w: 10, d: 13, floors: 8, apart: 3, bars: 'middle' } },
    { p: 'tow_struts', at: [0, 29, 0.5], o: { w: 10, d: 13, h: 3, out: 2.25 } },
    {
      p: 'tow_floors',
      at: [0, 32, 0.5],
      o: { ...body, w: 14.5, d: 17.5, floors: 4, apart: 3.3, bars: 'middle', cornice: 1, out: 0.5 },
    },
    { p: 'hip_roof', at: [0, 44, 0.5], o: { w: 14.5, d: 17.5, rise: 5, eave: 0.6, courses: 3 } },
    { p: 'dormer', at: [0, 44.5, -7.5], o: { w: 2.25, h: 1.5, d: 2.5, skin: 'trim' } },
    { p: 'dormer', at: [0, 44.5, 8.5], turn: 4, o: { w: 2.25, h: 1.5, d: 2.5, skin: 'trim' } },

    { p: 'planter', at: [2.75, 0, -7.75], o: { w: 1, d: 1, h: 0.75, tall: 1, skin: 'trim' } },
    { p: 'planter', at: [-2.75, 0, -7.75], o: { w: 1, d: 1, h: 0.75, tall: 1, skin: 'trim' } },
    { p: 'hedge', at: [5.5, 0, -11.25], o: { w: 4.5, h: 0.75 } },
    { p: 'hedge', at: [-5.5, 0, -11.25], o: { w: 4.5, h: 0.75 } },
    { p: 'tree_spot', at: [6.25, 0, -8.25] },
    { p: 'tree_spot', at: [-5.5, 0, 10.25] },
    { p: 'tree_spot', at: [5.5, 0, 10.25] },
  ],
};
export default recipe;
