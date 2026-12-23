import type { Recipe, Use } from '../kit/recipe';

/** A green hill of homes: six great steps with a hedge round each, balconies up the middle, small trees on the ledges. */
const STEPS: [number, number, number][] = [
  // Its foot, its width and its depth.
  [4.25, 21, 26],
  [16.25, 18, 22],
  [28.25, 15, 18],
  [40.25, 12, 14],
  [52.25, 9, 10],
  [64.25, 6, 6],
];
const step = ([y, w, d]: [number, number, number], k: number): Use[] => {
  const body = {
    w,
    d,
    floors: 4,
    high: 1.75,
    sill: 0.7,
    win: 2.5,
    bars: k === 5 ? 'none' : 'middle',
    apart: k === 5 ? 3 : 4,
  };
  const skin = 'wall';
  const gap = k === 5 ? 0 : 4;
  const uses: Use[] = [
    {
      p: 'tow_floors',
      at: [0, y, 1],
      o: { ...body, skin, gap, gapOn: 'front', top: 'grass', edge: 'hedge' },
    },
  ];
  if (gap)
    uses.push({
      p: 'tow_balconies',
      at: [0, y, 1 - d / 2],
      o: {
        w: 3,
        floors: 4,
        out: 1.25,
        skin: 'accent',
        walls: 'trim',
        wall: 0.5,
        door: 2.25,
        lid: false,
      },
    });
  return uses;
};
const tree = (k: number, side: number): Use => {
  const [y, w, d] = STEPS[k]!;
  return {
    p: 'topiary',
    at: [side * (w / 2 - 1.1), y + 12, 2 - d / 2],
    o: { shape: 'ball', r: 0.75, h: 2.5, box: false },
  };
};

const recipe: Recipe = {
  v: 1,
  id: 'R203',
  name: 'Green hill of homes',
  w: 24,
  d: 32,
  paint: {
    wall: 'honey',
    wall_alt: 'cream',
    accent: 'tomato',
    awning: 'blue',
    door: 'teal',
    roof: 'terracotta',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 32, of: 'grass' } },
    { p: 'ground', at: [0, 0, -14.25], o: { w: 12, d: 3.5, of: 'paving', layer: 1 } },

    {
      p: 'tow_floors',
      at: [0, 0, 1],
      o: {
        w: 22.5,
        d: 27.5,
        floors: 1,
        storey: 4.25,
        win: 2.5,
        high: 2.5,
        sill: 0.8,
        apart: 4.25,
        skin: 'trim',
        gap: 8,
        bars: 'middle',
        edge: 'hedge',
      },
    },
    {
      p: 'shopfront',
      at: [0, 0.1, -12.75],
      o: { w: 6.5, h: 3.25, panes: 2, door: 'middle', base: 0.25, skin: 'door' },
    },
    { p: 'awning', at: [0, 3.8, -12.85], o: { w: 7, out: 2, drop: 0.75, stripes: 7, edge: 0.4 } },

    ...STEPS.flatMap(step),
    ...[0, 2].flatMap((k) => [tree(k, 1), tree(k, -1)]),
    ...[tree(1, 1)],
    { p: 'hip_roof', at: [0, 76.25, 1], o: { w: 6, d: 6, rise: 3.5, eave: 0.6, courses: 2 } },

    { p: 'tree_spot', at: [-9.75, 0, -14.25] },
    { p: 'tree_spot', at: [9.75, 0, -14.25] },
  ],
};
export default recipe;
