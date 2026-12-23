import type { Recipe } from '../kit/recipe';

/** The lantern: an eight-sided tower whose top is a ring of tall lit windows under a pointed roof. */
const tube = { plan: 'tube', sides: 8 };

const recipe: Recipe = {
  v: 1,
  id: 'R213-5',
  name: 'Eight-sided lantern',
  w: 16,
  d: 24,
  paint: { wall: 'rose', accent: 'navy', roof: 'slate', awning: 'red', door: 'navy', sign: 'yellow' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -9.5], o: { w: 6, d: 5, of: 'paving', layer: 1 } },

    {
      p: 'tow_floors',
      at: [0, 0, 0.5],
      o: {
        ...tube,
        w: 15.5,
        d: 15.5,
        floors: 1,
        storey: 5,
        win: 3,
        high: 3,
        sill: 0.8,
        skin: 'trim',
        bars: 'middle',
        cornice: 0.7,
        edge: 'hedge',
        on: 'not_front',
      },
    },
    {
      p: 'shopfront',
      at: [0, 0.1, -7.25],
      o: { w: 5, h: 3.25, panes: 2, door: 'middle', base: 0.25, skin: 'door' },
    },
    { p: 'awning', at: [0, 3.8, -7.35], o: { w: 5.5, out: 2, drop: 0.75, stripes: 5, edge: 0.4 } },

    {
      p: 'tow_floors',
      at: [0, 5, 0.5],
      o: {
        ...tube,
        w: 14,
        d: 14,
        floors: 19,
        high: 1.75,
        sill: 0.7,
        win: 2.75,
        bars: 'thirds',
        apart: 3.5,
        piers: 'trim',
        on: 'not_front',
        cornice: 1,
        out: 0.45,
        edge: 'hedge',
      },
    },
    {
      p: 'tow_balconies',
      at: [0, 5, -6.45],
      o: { w: 4, floors: 18, out: 1.25, skin: 'accent', walls: 'trim', door: 3, plants: 5 },
    },

    // The lantern.
    {
      p: 'tow_floors',
      at: [0, 62, 0.5],
      o: {
        ...tube,
        w: 10.5,
        d: 10.5,
        floors: 1,
        storey: 6,
        over: 1.5,
        win: 3,
        high: 4.75,
        sill: 0.75,
        bars: 'cross',
        lamp: true,
        skin: 'trim',
        cornice: 0.9,
        out: 0.5,
      },
    },
    {
      p: 'cone_roof',
      at: [0, 69.5, 0.5],
      o: { r: 5, rise: 7.5, eave: 0.75, courses: 3, skin: 'accent', finial: 'sign' },
    },

    { p: 'hedge', at: [5.5, 0, -11.25], o: { w: 4.5, h: 0.75 } },
    { p: 'hedge', at: [-5.5, 0, -11.25], o: { w: 4.5, h: 0.75 } },
    { p: 'tree_spot', at: [5.5, 0, 10.5] },
    { p: 'tree_spot', at: [-5.5, 0, 10.5] },
  ],
};
export default recipe;
