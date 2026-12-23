import type { Recipe } from '../kit/recipe';

/** A ship's prow: an ivory wedge that comes to a rounded nose at the road, with a copper-domed lookout on the point of it. */
const hull = { plan: 'wedge', r: 3 };

const recipe: Recipe = {
  v: 1,
  id: 'R222',
  name: 'Ship’s prow',
  w: 24,
  d: 24,
  paint: { wall: 'ivory', accent: 'verdigris', awning: 'blue', door: 'navy', sign: 'yellow' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -10], o: { w: 9, d: 4, of: 'paving', layer: 1 } },

    // The foot: tall windows down both sides, the way in at the very point.
    {
      p: 'tow_floors',
      at: [0, 0, 0.5],
      o: {
        ...hull,
        w: 22,
        d: 21,
        r: 3.25,
        floors: 1,
        storey: 5,
        win: 2.5,
        high: 3.25,
        sill: 0.75,
        apart: 3.5,
        frame: 'none',
        bars: 'cross',
        on: 'not_front',
        skin: 'trim',
        cornice: 0.8,
        out: 0.45,
      },
    },
    { p: 'door', at: [0, 0.1, -10], o: { w: 2, h: 3.25, leaves: 2, glass: 'full' } },
    { p: 'canopy', at: [0, 3.75, -10], o: { w: 3, out: 1.5, h: 0.5, skin: 'accent' } },

    // Twelve storeys, a pale line round every third like a deck, and a deep cornice.
    {
      p: 'tow_floors',
      at: [0, 5, 0.5],
      o: {
        ...hull,
        w: 21,
        d: 20,
        floors: 12,
        storey: 3.25,
        win: 2.25,
        high: 2,
        sill: 0.7,
        apart: 3.4,
        frame: 'none',
        bars: 'middle',
        cornice: 1.5,
        out: 0.8,
        lines: 3,
      },
    },

    // A window up the very nose.
    {
      p: 'tow_floors',
      at: [0, 5, 0.5],
      o: {
        ...hull,
        w: 21,
        d: 20,
        floors: 12,
        storey: 3.25,
        win: 1.75,
        high: 2,
        sill: 0.7,
        frame: 'none',
        bars: 'middle',
        on: 'front',
        top: 'wall',
      },
    },

    // The lookout on the nose, and a long garden behind it.
    {
      p: 'tow_floors',
      at: [0, 44, -6.25],
      o: {
        plan: 'tube',
        w: 5.5,
        d: 5.5,
        sides: 8,
        floors: 1,
        storey: 4,
        win: 1.25,
        high: 2.5,
        sill: 0.75,
        lamp: true,
        frame: 'none',
        skin: 'trim',
        cornice: 0.5,
        out: 0.4,
      },
    },
    { p: 'dome', at: [0, 48, -6.25], o: { r: 2.75, h: 2.75, sides: 8, skin: 'accent' } },
    { p: 'pennant', at: [0, 50.5, -6.25], o: { h: 4, w: 2.25, skin: 'awning' } },
    { p: 'block', at: [0, 44, 5.75], o: { w: 9, d: 5, h: 3, skin: 'trim' } },
    { p: 'topiary', at: [0, 44, -0.5], o: { shape: 'ball', r: 1.25, h: 3, box: true }, row: [2, 5] },

    { p: 'tree_spot', at: [-9.75, 0, -9] },
    { p: 'tree_spot', at: [9.75, 0, -9] },
    { p: 'tree_spot', at: [-8, 0, -4.5] },
    { p: 'tree_spot', at: [8, 0, -4.5] },
    { p: 'hedge', at: [8.25, 0, -11.25], o: { w: 6.5, h: 0.75 } },
    { p: 'hedge', at: [-8.25, 0, -11.25], o: { w: 6.5, h: 0.75 } },
  ],
};
export default recipe;
