import type { Recipe } from '../kit/recipe';

/** Balconies round the corners and a pergola on the roof: a sunny block on a brick foot. */
const corner = { w: 4, d: 5, out: 1.5, floors: 8, lid: false, skin: 'accent', floor: 'trim', round: true };
const body = { w: 12, d: 14.5, floors: 8, high: 1.75, sill: 0.7, bars: 'middle' };

const recipe: Recipe = {
  v: 1,
  id: 'R211-2',
  name: 'Corner balconies and a pergola',
  w: 16,
  d: 24,
  paint: {
    wall: 'apricot',
    wall_alt: 'brick',
    accent: 'verdigris',
    awning: 'green',
    door: 'teal',
    wood: 'larch',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -9.5], o: { w: 5, d: 5, of: 'paving', layer: 1 } },

    {
      p: 'tow_floors',
      at: [0, 0, 0.5],
      o: {
        w: 13,
        d: 15.5,
        floors: 1,
        storey: 4.75,
        win: 2.25,
        high: 2.25,
        sill: 0.85,
        apart: 4.25,
        on: 'sides',
        frame: 'card',
        bars: 'middle',
        skin: 'wall_alt',
      },
    },
    { p: 'porch', at: [0, 0, -7.25], o: { w: 3.5, out: 2, h: 3, roof: 'gable', step: 0.25 } },
    { p: 'door', at: [0, 0.25, -7.25], o: { w: 2, h: 2.75, leaves: 2, glass: 'full' } },
    { p: 'window', at: [4.25, 1, -7.25], o: { w: 2.5, h: 2.5, bars: 'cross' } },
    { p: 'window', at: [-4.25, 1, -7.25], o: { w: 2.5, h: 2.5, bars: 'cross' } },
    {
      p: 'window',
      at: [0, 1, 8.25],
      turn: 4,
      o: { w: 2.5, h: 2.25, bars: 'middle', frame: 'thin' },
      row: [3, 4],
    },

    {
      p: 'tow_floors',
      at: [0, 4.75, 0.5],
      o: { ...body, win: 2.5, apart: 3.75, on: 'back', cornice: 0.9, out: 0.45, edge: 'hedge' },
    },
    {
      p: 'tow_floors',
      at: [0, 4.75, 3],
      o: { ...body, d: 9.25, win: 2, apart: 3.25, on: 'sides', bars: 'none' },
    },
    { p: 'tow_floors', at: [0, 4.75, 0.5], o: { ...body, w: 4, win: 1.75, on: 'front' } },
    { p: 'tow_corner_balconies', at: [-6, 4.75, -6.75], o: corner },
    { p: 'tow_corner_balconies', at: [6, 4.75, -6.75], flip: true, o: corner },

    {
      p: 'tow_pergola',
      at: [0, 28.75, -2.25],
      o: { w: 9.5, d: 6, h: 3, beams: 4, skin: 'trim', leaves: true },
    },
    { p: 'block', at: [0, 28.75, 4], o: { w: 6, d: 4, h: 3, skin: 'wall_alt' } },
    { p: 'band', at: [0, 31.25, 4], o: { w: 6, d: 4, style: 'cornice', h: 0.5, out: 0.35 } },

    { p: 'hedge', at: [5.25, 0, -11.25], o: { w: 5, h: 0.75 } },
    { p: 'hedge', at: [-5.25, 0, -11.25], o: { w: 5, h: 0.75 } },
    { p: 'tree_spot', at: [-5.5, 0, 10.5] },
    { p: 'tree_spot', at: [5.5, 0, 10.5] },
  ],
};
export default recipe;
