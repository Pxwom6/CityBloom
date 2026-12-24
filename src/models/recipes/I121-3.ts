import type { Recipe } from '../kit/recipe';

/** The chip works: a computer chip on ten golden legs, stepping over its own front hall, the lines on its back alight. */
const recipe: Recipe = {
  v: 1,
  id: 'I121-3',
  name: 'Chip works',
  w: 16,
  d: 24,
  paint: {
    wall: 'coal',
    wall_alt: 'white',
    roof: 'coal',
    accent: 'leaf',
    sign: 'marigold',
    awning: 'leaf',
    door: 'marigold',
    metal: 'sunflower',
    grass: 'leaf',
    shop_glass: 'lemon',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, 0], o: { w: 5, d: 23.5, of: 'paving', layer: 1 } },
    { p: 'block', at: [0, 0, 0], o: { w: 8.5, d: 17, h: 3.6, skin: 'wall_alt' } },
    { p: 'again_chip', at: [0, 0, 0], o: { w: 10.5, d: 19.5, under: 3.5, h: 4.25, n: 5 } },
    { p: 'door', at: [0, 0.05, -8.5], o: { w: 2.25, h: 3, leaves: 2, glass: 'full' } },
    { p: 'ribbon', at: [0, 0.5, -8.5], o: { w: 2.25, h: 2.5, runs: 1, frame: 'thin' }, row: [2, 5.5] },
    { p: 'ribbon', at: [4.25, 0.5, 0], turn: 6, o: { w: 15, h: 2.5, runs: 5, frame: 'thin' } },
    { p: 'ribbon', at: [-4.25, 0.5, 0], turn: 2, o: { w: 15, h: 2.5, runs: 5, frame: 'thin' } },
    { p: 'roll_door', at: [1.75, 0.05, 8.5], turn: 4, o: { w: 3.25, h: 3.25, ribs: 4 } },
    { p: 'window', at: [-2.25, 0.75, 8.5], turn: 4, o: { w: 2, h: 2, frame: 'thin' } },
    { p: 'hedge', at: [0, 0, -11.25], o: { w: 4, d: 0.75, h: 0.75 }, row: [2, 10.5] },
  ],
};
export default recipe;
