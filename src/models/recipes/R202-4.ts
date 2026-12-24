import type { Recipe, Use } from '../kit/recipe';

/** A giant bookshelf: four white shelves of coloured books, every spine a stack of rooms. */
const Y = [4.5, 15.25, 26, 36.75];
const shelf = (y: number, k: number): Use[] => [
  { p: 'tow_books', at: [0, y + 0.75, -5], o: { w: 20, h: 10, out: 2, first: k * 3, lean: k % 2 === 1 } },
  {
    p: 'tow_books',
    at: [0, y + 0.75, 5],
    turn: 4,
    o: { w: 20, h: 10, out: 2, first: k * 3 + 1, lean: k % 2 === 0 },
  },
  { p: 'block', at: [0, y, 0], o: { w: 21, d: 15, h: 0.75, skin: 'trim' } },
];

const recipe: Recipe = {
  v: 1,
  id: 'R202-4',
  name: 'Giant bookshelf',
  w: 24,
  d: 24,
  paint: {
    wall: 'white',
    wall_alt: 'lagoon',
    accent: 'tomato',
    sign: 'yellow',
    awning: 'blue',
    door: 'plum',
    wood: 'oak',
    metal: 'verdigris',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -9.5], o: { w: 8, d: 5, of: 'paving', layer: 1 } },

    { p: 'block', at: [0, 0, 0], o: { w: 21, d: 14, h: 4.5, skin: 'wood' } },
    { p: 'shopfront', at: [0, 0.1, -7], o: { w: 7, h: 3.5, panes: 2, door: 'middle', base: 0.25 } },
    { p: 'window', at: [7.25, 1, -7], o: { w: 3, h: 2.5, bars: 'middle' } },
    { p: 'window', at: [-7.25, 1, -7], o: { w: 3, h: 2.5, bars: 'middle' } },
    { p: 'window', at: [0, 1, 7], turn: 4, o: { w: 3, h: 2.5, bars: 'middle' }, row: [3, 6] },

    // The back of the shelves, their sides, and a board over the lot.
    { p: 'block', at: [0, 4.5, 0], o: { w: 20, d: 10, h: 43.5, skin: 'wall' } },
    {
      p: 'tow_floors',
      at: [10.5, 4.5, 0],
      o: {
        w: 1,
        d: 15.5,
        floors: 14,
        storey: 3,
        over: 1.25,
        win: 2.25,
        high: 1.75,
        apart: 4.75,
        on: 'sides',
        bars: 'middle',
        skin: 'trim',
      },
    },
    {
      p: 'tow_floors',
      at: [-10.5, 4.5, 0],
      o: {
        w: 1,
        d: 15.5,
        floors: 14,
        storey: 3,
        over: 1.25,
        win: 2.25,
        high: 1.75,
        apart: 4.75,
        on: 'sides',
        bars: 'middle',
        skin: 'trim',
      },
    },
    ...Y.flatMap(shelf),
    { p: 'block', at: [0, 47.5, 0], o: { w: 22, d: 15.5, h: 1, skin: 'trim' } },

    // A lamp and a plant stand on top, as they do.
    { p: 'topiary', at: [-6.5, 48.5, 0], o: { shape: 'ball', r: 2, h: 5, box: false } },
    { p: 'turret', at: [5.5, 48.5, 0], o: { r: 0.75, h: 2.5, sides: 6, skin: 'trim' } },
    {
      p: 'cone_roof',
      at: [5.5, 51, 0],
      o: { r: 2, rise: 2, eave: 0.35, courses: 1, sides: 8, flared: false, skin: 'accent', finial: 'none' },
    },

    { p: 'hedge', at: [8, 0, -11.25], o: { w: 7, h: 0.75 } },
    { p: 'hedge', at: [-8, 0, -11.25], o: { w: 7, h: 0.75 } },
    { p: 'tree_spot', at: [-9.5, 0, 10] },
    { p: 'tree_spot', at: [9.5, 0, 10] },
    { p: 'tree_spot', at: [-9.5, 0, -9.5] },
  ],
};
export default recipe;
