import type { Recipe, Use } from '../kit/recipe';

/** A garden staircase: five slices of a tower, each four or five storeys taller than the one before, a garden on every step. */
const STEPS = [4, 9, 14, 19, 23];
const DEEP = 5;
const slice = (k: number): Use[] => {
  const floors = STEPS[k]!;
  const under = k ? STEPS[k - 1]! : 0;
  const z = -8.75 + DEEP * k;
  const top = 4.5 + floors * 3;
  const body = { w: 19, d: DEEP, high: 1.75, sill: 0.7 };
  const uses: Use[] = [
    // The storeys that show over the step before, and the walls down both sides (a hair lower, or their
    // roofs show through the lawns).
    {
      p: 'tow_floors',
      at: [0, 4.55 + under * 3, z],
      o: {
        ...body,
        floors: floors - under,
        win: 2.75,
        apart: 4.4,
        on: 'front',
        bars: 'middle',
        top: 'grass',
        edge: 'hedge',
        life: 'boxes',
      },
    },
    {
      p: 'tow_floors',
      at: [0, 4.5, z],
      o: {
        ...body,
        floors,
        win: 2.25,
        apart: 5,
        join: 2,
        frame: 'strip',
        bars: 'middle',
        on: 'sides',
        top: 'wall',
      },
    },
  ];
  if (k < 4)
    uses.push(
      { p: 'topiary', at: [6 - k, top, z - 0.75], o: { shape: 'ball', r: 1, h: 2, box: false } },
      { p: 'topiary', at: [-7 + k * 1.5, top, z - 0.5], o: { shape: 'ball', r: 0.75, h: 1.75, box: false } },
    );
  return uses;
};

const recipe: Recipe = {
  v: 1,
  id: 'R213',
  name: 'Garden staircase',
  w: 24,
  d: 32,
  paint: { wall: 'cream', accent: 'verdigris', awning: 'green', door: 'teal', sign: 'yellow' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 32, of: 'grass' } },
    { p: 'ground', at: [0, 0, -14], o: { w: 9, d: 4, of: 'paving', layer: 1 } },

    {
      p: 'tow_floors',
      at: [0, 0, 1.25],
      o: {
        w: 20.5,
        d: 26.5,
        floors: 1,
        storey: 4.5,
        win: 2.75,
        high: 2.75,
        sill: 0.8,
        apart: 4.5,
        skin: 'trim',
        gap: 7,
        bars: 'middle',
      },
    },
    {
      p: 'shopfront',
      at: [0, 0.1, -12],
      o: { w: 6, h: 3.25, panes: 2, door: 'middle', base: 0.25, skin: 'door' },
    },
    { p: 'awning', at: [0, 3.8, -12.1], o: { w: 6.5, out: 2, drop: 0.75, stripes: 5, edge: 0.4 } },

    ...STEPS.flatMap((_, k) => slice(k)),
    // The back, the tallest wall of all: balconies up the middle of it.
    {
      p: 'tow_floors',
      at: [0, 4.5, 11.25],
      o: {
        w: 19,
        d: DEEP,
        floors: 23,
        high: 1.75,
        sill: 0.7,
        win: 2.5,
        apart: 3.6,
        join: 2,
        frame: 'strip',
        bars: 'middle',
        on: 'back',
        gap: 6,
        gapOn: 'back',
        top: 'wall',
      },
    },
    {
      p: 'tow_balconies',
      at: [0, 4.5, 13.75],
      turn: 4,
      o: { w: 4.5, floors: 22, out: 0.75, skin: 'accent', walls: 'trim', door: 3.25 },
    },
    { p: 'block', at: [0, 73.5, 11.75], o: { w: 8, d: 3, h: 3, skin: 'trim' } },

    { p: 'tree_spot', at: [-9.75, 0, -14] },
    { p: 'tree_spot', at: [9.75, 0, -14] },
    { p: 'hedge', at: [7, 0, -15.25], o: { w: 3.5, h: 0.75 } },
    { p: 'hedge', at: [-7, 0, -15.25], o: { w: 3.5, h: 0.75 } },
  ],
};
export default recipe;
