import type { Recipe, Use } from '../kit/recipe';

/** The chimney-pot terrace: four brick cottages under one long roof, with two great chimney stacks between them. */
const cottage = (k: number): Use[] => {
  const x = -5.9 + k * 3.95;
  const s = k % 2 ? 1 : -1;
  return [
    { p: 'flat_stoop', at: [x - s * 1, 0, -4], o: { w: 1.25, n: 2, rise: 0.4, landing: 0.5, side: 0.1 } },
    {
      p: 'door',
      at: [x - s * 1, 0.4, -4],
      o: { w: 1.25, h: 2.4, top: 'arch', glass: k % 2 ? 'over' : 'light' },
    },
    { p: 'window', at: [x + s * 0.8, 0.8, -4], o: { w: 1.75, h: 1.6, bars: 'cross', sill: true } },
    { p: 'window', at: [x + s * 0.8, 3.75, -4], o: { w: 1.75, h: 1.4, bars: 'cross' } },
    { p: 'window', at: [x - s * 1, 3.75, -4], o: { w: 1, h: 1.4 } },
    { p: 'door', at: [x + s * 1, 0.1, 4], turn: 4, o: { w: 1.25, h: 2.1, glass: 'light' } },
    { p: 'window', at: [x - s * 0.75, 0.9, 4], turn: 4, o: { w: 1.25, h: 1.25, frame: 'thin' } },
    { p: 'window', at: [x, 3.75, 4], turn: 4, o: { w: 1.5, h: 1.25, frame: 'thin' } },
  ];
};

const recipe: Recipe = {
  v: 1,
  id: 'R101-2',
  name: 'Chimney-pot terrace',
  w: 16,
  d: 16,
  paint: {
    wall: 'brick',
    wall_alt: 'cream',
    roof: 'slate',
    accent: 'marigold',
    door: 'sunflower',
    awning: 'red',
    sign: 'yellow',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16 } },
    { p: 'ground', at: [0, 0, -6], o: { w: 3.25, d: 4, of: 'paving', layer: 1 }, row: [2, 7.9] },
    { p: 'block', at: [0, 0, 0], o: { w: 15.75, d: 8, h: 5.5 } },
    {
      p: 'flat_cornice',
      at: [0, 2.95, -4],
      o: { w: 15.75, h: 0.35, out: 0.15, style: 'line', skin: 'wall_alt' },
    },
    { p: 'flat_cornice', at: [0, 5.05, -4], o: { w: 15.75, h: 0.45, out: 0.3, style: 'shelf' } },
    {
      p: 'house_roof',
      at: [0, 5.5, 0],
      turn: 2,
      o: { w: 8, d: 15.75, rise: 3.25, eave: 0.4, verge: 0, courses: 4, edge: 'roof' },
    },
    {
      p: 'flat_stack',
      at: [-4, 6.5, 0],
      turn: 2,
      o: { w: 3.5, d: 1.5, h: 5, pots: 5, pot: 'accent', skin: 'wall' },
    },
    {
      p: 'flat_stack',
      at: [4, 6.5, 0],
      turn: 2,
      o: { w: 3.5, d: 1.5, h: 5, pots: 5, pot: 'accent', skin: 'wall' },
    },
    ...[0, 1, 2, 3].flatMap(cottage),
    { p: 'hedge', at: [0, 0, -7.6], o: { w: 4, d: 0.5, h: 0.75 } },
    { p: 'hedge', at: [0, 0, -7.6], o: { w: 2, d: 0.5, h: 0.75 }, row: [2, 13.75] },
    { p: 'window', at: [-7.875, 3.75, 0], turn: 2, o: { w: 1, h: 1.4, frame: 'flat' }, row: [2, 3] },
    { p: 'window', at: [7.875, 3.75, 0], turn: 6, o: { w: 1, h: 1.4, frame: 'flat' }, row: [2, 3] },
    { p: 'washing', at: [-4, 0, 6.25], o: { w: 5, n: 5 } },
    { p: 'hedge', at: [0, 0, 7.6], o: { w: 15.5, d: 0.5, h: 1 } },
    { p: 'tree_spot', at: [4, 0, 6] },
  ],
};
export default recipe;
