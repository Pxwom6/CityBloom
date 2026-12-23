import type { Recipe, Use } from '../kit/recipe';

/** The three bears' terrace: a small house, a middle one and a big one arm in arm, down to their doors, chimneys and gates. */
const bear = (x: number, w: number, s: number, skin: 'wall' | 'wall_alt'): Use[] => {
  // Everything about a house is `s` times the middle one's.
  const n = (v: number) => Math.round(v * s * 4) / 4;
  const h = n(5.25);
  const front = -3.5 - s;
  return [
    { p: 'block', at: [x, 0, (front + 4) / 2], o: { w, d: 4 - front, h, skin } },
    {
      p: 'house_roof',
      at: [x, h, (front + 4) / 2],
      o: { w, d: 4 - front, rise: n(3), eave: 0.1, verge: 0.35, courses: 3, ends: skin, edge: 'trim' },
    },
    { p: 'stairs', at: [x + w * 0.2, 0, front], o: { w: n(1.75), n: 2, rise: 0.25 } },
    {
      p: 'door',
      at: [x + w * 0.2, 0.25, front],
      o: { w: n(1.25), h: Math.max(2, n(2.25)), top: 'round', glass: 'light' },
    },
    {
      p: 'window',
      at: [x - w * 0.22, n(0.9), front],
      o: { w: n(1.5), h: n(1.5), bars: 'cross', sill: true },
    },
    { p: 'window', at: [x, n(3.4), front], o: { w: n(1), h: n(1.25), bars: 'rail' }, row: [2, n(1.75)] },
    { p: 'round_window', at: [x, h + n(0.95), front], o: { r: n(0.45) || 0.25, bars: 'none' } },
    { p: 'chimney', at: [x + w * 0.27, h + n(1), 1.5], o: { w: n(0.75), d: n(0.75), h: n(2.75), skin } },
    { p: 'door', at: [x - w * 0.2, 0.1, 4], turn: 4, o: { w: 1.25, h: 2, glass: 'light' } },
    { p: 'window', at: [x + w * 0.22, 0.9, 4], turn: 4, o: { w: n(1.25), h: n(1.25), frame: 'thin' } },
    { p: 'window', at: [x, n(3.4), 4], turn: 4, o: { w: n(1.75), h: n(1.25), frame: 'thin' } },
    { p: 'low_wall', at: [x - w * 0.2, 0, -7.75], o: { w: w * 0.5 - 0.25, h: n(0.75) } },
    {
      p: 'ground',
      at: [x + w * 0.2, 0, front / 2 - 4],
      o: { w: n(1.25), d: 8 + front, of: 'paving', layer: 1 },
    },
    { p: 'topiary', at: [x - w * 0.22, 0, -6.6], o: { shape: 'ball', r: n(0.5), h: n(1.25) } },
  ];
};

const recipe: Recipe = {
  v: 1,
  id: 'R101-3',
  name: 'Three bears’ terrace',
  w: 16,
  d: 16,
  paint: {
    wall: 'apricot',
    wall_alt: 'mint',
    roof: 'terracotta',
    accent: 'redbrick',
    door: 'teal',
    awning: 'red',
    sign: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16 } },
    ...bear(-5.5, 4.25, 0.75, 'wall'),
    ...bear(-0.75, 5.25, 1, 'wall_alt'),
    ...bear(4.75, 5.75, 1.25, 'wall'),
    { p: 'hedge', at: [0, 0, 7.6], o: { w: 15.5, d: 0.5, h: 1 } },
    { p: 'washing', at: [-3, 0, 6], o: { w: 5, n: 6 } },
    { p: 'tree_spot', at: [4.5, 0, 6] },
  ],
};
export default recipe;
