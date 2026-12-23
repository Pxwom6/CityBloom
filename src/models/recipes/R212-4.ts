import type { Recipe, Use } from '../kit/recipe';

/** Three garden tubes: round towers of three heights standing close, a little wood on the roof of each. */
const tube = (x: number, z: number, floors: number): Use[] => {
  const top = 4.5 + floors * 3;
  return [
    {
      p: 'tow_floors',
      at: [x, 4.5, z],
      o: {
        plan: 'tube',
        w: 11,
        d: 11,
        sides: 9,
        floors,
        win: 2.25,
        high: 1.75,
        sill: 0.7,
        apart: 3.5,
        cornice: 0.9,
        out: 0.45,
        edge: 'hedge',

        top: 'grass',
      },
    },
    { p: 'topiary', at: [x + 1.5, top, z - 1], o: { shape: 'ball', r: 1.75, h: 4, box: false } },
    { p: 'topiary', at: [x - 1.75, top, z + 1], o: { shape: 'ball', r: 1.25, h: 3, box: false } },
  ];
};

const recipe: Recipe = {
  v: 1,
  id: 'R212-4',
  name: 'Three garden tubes',
  w: 24,
  d: 24,
  paint: { wall: 'pistachio', accent: 'tomato', awning: 'red', door: 'teal', sign: 'yellow' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -10], o: { w: 9, d: 4, of: 'paving', layer: 1 } },

    {
      p: 'tow_floors',
      at: [0, 0, 0.5],
      o: {
        w: 22,
        d: 20,
        plan: 'cut',
        r: 5,
        floors: 1,
        storey: 4.5,
        win: 2.75,
        high: 2.75,
        sill: 0.8,
        apart: 4.25,
        skin: 'trim',
        bars: 'middle',
        edge: 'hedge',
        gap: 7,
      },
    },
    {
      p: 'shopfront',
      at: [0, 0.1, -9.5],
      o: { w: 6, h: 3.25, panes: 2, door: 'middle', base: 0.25, skin: 'door' },
    },
    { p: 'awning', at: [0, 3.8, -9.6], o: { w: 6.5, out: 1.75, drop: 0.75, stripes: 5, edge: 0.4 } },

    ...tube(0, 4.25, 15),
    ...tube(4.9, -3, 11),
    ...tube(-4.9, -3, 7),

    { p: 'tree_spot', at: [10, 0, -9.75] },
    { p: 'tree_spot', at: [-10, 0, -9.75] },
    { p: 'tree_spot', at: [-10, 0, 10] },
    { p: 'tree_spot', at: [10, 0, 10] },
  ],
};
export default recipe;
