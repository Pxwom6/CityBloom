import type { Recipe, Use } from '../kit/recipe';

/** The beach-hut terrace: four tall, narrow huts in painted stripes, each with a deck, a door and a steep little gable. */
const hut = (k: number): Use[] => {
  const x = -5.7 + k * 3.8;
  const s = k % 2 ? 1 : -1;
  const skin = k % 2 ? 'wall_alt' : 'wall';
  return [
    { p: 'block', at: [x, 0, -0.5], o: { w: 3.75, d: 8.5, h: 5.75, skin } },
    {
      p: 'house_roof',
      at: [x, 5.75, -0.5],
      o: { w: 3.75, d: 8.5, rise: 3.25, eave: 0.05, verge: 0.45, courses: 2, ends: skin },
    },
    { p: 'flat_stripes', at: [x, 0, -4.75], o: { w: 3.75, h: 5.75, n: 4, peak: 3.25 } },
    { p: 'block', at: [x, 0, -5.35], o: { w: 3.5, d: 1.25, h: 0.35, skin: 'wood', top: 'wood' } },
    { p: 'stairs', at: [x + s * 0.8, 0, -5.95], o: { w: 1.25, n: 1, rise: 0.25, skin: 'wood' } },
    {
      p: 'awning',
      at: [x - s * 0.8, 2.55, -4.75],
      o: { w: 1.75, out: 0.75, drop: 0.5, stripes: 3, edge: 0.25 },
    },
    { p: 'door', at: [x + s * 0.8, 0.35, -4.75], o: { w: 1.25, h: 2.1, glass: 'light' } },
    { p: 'window', at: [x - s * 0.8, 0.9, -4.75], o: { w: 1.25, h: 1.4 } },
    { p: 'window', at: [x, 3.85, -4.75], o: { w: 1.75, h: 1.5, bars: 'cross' } },
    { p: 'round_window', at: [x, 6.75, -4.75], o: { r: 0.5, bars: 'none' } },
    { p: 'door', at: [x - s * 0.9, 0.1, 3.75], turn: 4, o: { w: 1.25, h: 2.1, glass: 'light' } },
    { p: 'window', at: [x + s * 0.8, 0.9, 3.75], turn: 4, o: { w: 1.25, h: 1.25, frame: 'thin' } },
    { p: 'window', at: [x, 3.75, 3.75], turn: 4, o: { w: 1.5, h: 1.25, frame: 'thin' } },
  ];
};

const recipe: Recipe = {
  v: 1,
  id: 'R101',
  name: 'Beach-hut terrace',
  w: 16,
  d: 16,
  paint: {
    wall: 'lagoon',
    wall_alt: 'rose',
    roof: 'slate',
    accent: 'sunflower',
    door: 'sunflower',
    awning: 'red',
    sign: 'yellow',
    wood: 'larch',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16 } },
    { p: 'ground', at: [0, 0, -7.1], o: { w: 15.75, d: 1.75, of: 'paving', layer: 1 } },
    ...[0, 1, 2, 3].flatMap(hut),
    { p: 'parasol', at: [-1.9, 0, -7], o: { r: 1 } },
    { p: 'parasol', at: [5.5, 0, 6], o: { r: 1.25 } },
    { p: 'window', at: [-7.575, 0.9, -0.5], turn: 2, o: { w: 1.25, h: 1.4, frame: 'thin' }, up: [2, 2.9] },
    { p: 'window', at: [7.575, 0.9, -0.5], turn: 6, o: { w: 1.25, h: 1.4, frame: 'thin' }, up: [2, 2.9] },
    { p: 'washing', at: [-4.5, 0, 6], o: { w: 5, n: 5 } },
    { p: 'low_wall', at: [0, 0, 7.75], o: { w: 15.75, h: 0.75 } },
    { p: 'tree_spot', at: [1.25, 0, 6.25] },
  ],
};
export default recipe;
