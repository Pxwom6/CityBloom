import type { Recipe, Use } from '../kit/recipe';

/** The artists' studios: four tall workshops with roofs all slanting one way, and a great window in every one. */
const studio = (k: number): Use[] => {
  const x = -5.85 + k * 3.9;
  // Each a hand's breadth before or behind the next, so that no two fronts lie in one plane.
  const z = k % 2 ? -4.5 : -4.35;
  const skin = k % 2 ? 'wall_alt' : 'wall';
  return [
    { p: 'block', at: [x, 0, z + 4.25], o: { w: 4, d: 8.5, h: 6.5, skin } },
    {
      p: 'lean_roof',
      at: [x, 6.5, z + 4.25],
      turn: 6,
      o: { w: 8.5, d: 4, rise: 2.75, eave: 0, courses: 0, gables: skin },
    },
    { p: 'window', at: [x, 3.1, z], o: { w: 3, h: 3.25, frame: 'deep', bars: 'grid' } },
    { p: 'door', at: [x + 1, 0.1, z], o: { w: 1.25, h: 2.4, glass: 'over' } },
    { p: 'window', at: [x - 0.75, 0.9, z], o: { w: 1.5, h: 1.5 } },
    {
      p: 'window',
      at: [x - 2, 7.5, z + 4.25],
      turn: 2,
      o: { w: 2.5, h: 1.25, frame: 'flat', bars: 'middle' },
      row: [2, 3.5],
    },
    { p: 'canopy', at: [x + 1, 2.6, z], o: { w: 1.75, out: 0.9, h: 0.25, skin: 'accent' } },
    { p: 'flower_box', at: [x, 2.8, z], o: { w: 3, skin: 'wood', flowers: k % 2 ? 'sign' : 'awning' } },
    { p: 'vent', at: [x - 1, 8, 2.5], o: { r: 0.35, h: 1.75 } },
    { p: 'window', at: [x, 3.6, z + 8.5], turn: 4, o: { w: 2, h: 1.75, frame: 'thin' } },
    { p: 'door', at: [x - 0.9, 0.1, z + 8.5], turn: 4, o: { w: 1.25, h: 2.25, glass: 'light' } },
    { p: 'window', at: [x + 0.8, 0.9, z + 8.5], turn: 4, o: { w: 1.25, h: 1.25, frame: 'thin' } },
  ];
};

const recipe: Recipe = {
  v: 1,
  id: 'R111',
  name: 'Artists’ studios',
  w: 16,
  d: 16,
  paint: {
    wall: 'periwinkle',
    wall_alt: 'cream',
    roof: 'pine',
    accent: 'tomato',
    door: 'tomato',
    awning: 'red',
    sign: 'yellow',
    metal: 'steel',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16 } },
    { p: 'ground', at: [0, 0, -5.25], o: { w: 15.75, d: 1.5, of: 'paving', layer: 1 } },
    ...[0, 1, 2, 3].flatMap(studio),
    { p: 'hedge', at: [0, 0, -7.5], o: { w: 6.5, d: 0.75, h: 0.75 }, row: [2, 9] },
    { p: 'window', at: [7.85, 2.5, -0.25], turn: 6, o: { w: 1.5, h: 2, frame: 'thin' }, row: [2, 3.5] },
    { p: 'window', at: [-7.85, 2.5, -0.25], turn: 2, o: { w: 1.5, h: 2, frame: 'thin' }, row: [2, 3.5] },
    { p: 'hedge', at: [0, 0, 7.6], o: { w: 15.5, d: 0.5, h: 1 } },
    { p: 'tree_spot', at: [-4, 0, 6] },
    { p: 'tree_spot', at: [5, 0, 6] },
  ],
};
export default recipe;
