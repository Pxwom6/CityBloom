import type { Recipe } from '../kit/recipe';

/** The silver sunburst: an ivory tower that steps in twice, and a crown of arches within arches up to a needle. */
const body = { win: 1.75, high: 2, sill: 0.6, apart: 3.25, frame: 'strip', frameSkin: 'metal' };

const recipe: Recipe = {
  v: 1,
  id: 'R223-3',
  name: 'Silver sunburst',
  w: 16,
  d: 24,
  paint: { wall: 'ivory', accent: 'sunflower', awning: 'blue', door: 'navy', metal: 'steel' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -9.5], o: { w: 7, d: 5, of: 'paving', layer: 1 } },

    {
      p: 'tow_floors',
      at: [0, 0, 0.5],
      o: {
        w: 14.5,
        d: 15.5,
        floors: 1,
        storey: 5,
        win: 2.25,
        high: 3,
        sill: 0.75,
        apart: 4,
        gap: 5.5,
        skin: 'trim',
        bars: 'cross',
        cornice: 0.8,
      },
    },
    { p: 'grand_arch', at: [0, 0, -7.25], o: { w: 3.5, h: 4, skin: 'metal' } },
    { p: 'door', at: [0, 0.1, -7.25], o: { w: 3, h: 3.5, leaves: 2, glass: 'full', top: 'arch' } },

    {
      p: 'tow_floors',
      at: [0, 5, 0.5],
      o: { ...body, w: 14, d: 15, floors: 7, cornice: 0.8, edge: 'hedge', lines: 0 },
    },
    { p: 'tow_floors', at: [0, 26, 0.5], o: { ...body, w: 11, d: 11, floors: 11, cornice: 0.5, out: 0.35 } },
    { p: 'tow_sunburst', at: [0, 59, 0.5], o: { w: 11, h: 14, tiers: 4, needle: 8 } },

    { p: 'topiary', at: [3.25, 0, -8.25], o: { shape: 'cone', r: 0.75, h: 2.5 } },
    { p: 'topiary', at: [-3.25, 0, -8.25], o: { shape: 'cone', r: 0.75, h: 2.5 } },
    { p: 'hedge', at: [5.75, 0, -11.25], o: { w: 4, h: 0.75 } },
    { p: 'hedge', at: [-5.75, 0, -11.25], o: { w: 4, h: 0.75 } },
    { p: 'tree_spot', at: [5.5, 0, 10.5] },
    { p: 'tree_spot', at: [-5.5, 0, 10.5] },
  ],
};
export default recipe;
