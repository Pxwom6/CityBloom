import type { Recipe } from '../kit/recipe';

/**
 * The chip works: the building is a computer chip, black, on silver legs, with gold lines running over its
 * roof from the square in the middle.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I121-3',
  name: 'Chip works',
  w: 16,
  d: 24,
  paint: {
    wall: 'coal',
    wall_alt: 'leaf',
    roof: 'coal',
    accent: 'coal',
    sign: 'marigold',
    awning: 'leaf',
    door: 'marigold',
    metal: 'steel',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -10.75], o: { w: 5, d: 2.5, of: 'paving', layer: 1 } },
    { p: 'ground', at: [0, 0, 10.75], o: { w: 12, d: 2.5, of: 'asphalt', layer: 1 } },

    { p: 'block', at: [0, 0, 0], o: { w: 11.5, d: 19, h: 5.5 } },
    { p: 'fac_chip_top', at: [0, 5.5, 0], o: { w: 11.5, d: 19, h: 0.6, lines: 6 } },
    { p: 'fac_chip_legs', at: [5.75, 0, 0], turn: 6, o: { w: 17.5, n: 7, h: 3.75, out: 1.75, wide: 1 } },
    { p: 'fac_chip_legs', at: [-5.75, 0, 0], turn: 2, o: { w: 17.5, n: 7, h: 3.75, out: 1.75, wide: 1 } },

    { p: 'door', at: [0, 0.05, -9.5], o: { w: 2.25, h: 3, leaves: 2, glass: 'full' } },
    { p: 'ribbon', at: [3.5, 1, -9.5], o: { w: 3.25, h: 2.25, runs: 2, frame: 'thin' } },
    { p: 'ribbon', at: [-3.5, 1, -9.5], o: { w: 3.25, h: 2.25, runs: 2, frame: 'thin' } },
    { p: 'window', at: [5.75, 4.1, 0], turn: 6, o: { w: 1.5, h: 1, frame: 'thin' }, row: [6, 2.75] },
    { p: 'window', at: [-5.75, 4.1, 0], turn: 2, o: { w: 1.5, h: 1, frame: 'thin' }, row: [6, 2.75] },
    { p: 'roll_door', at: [2.25, 0.05, 9.5], turn: 4, o: { w: 3.25, h: 3.25, ribs: 4 } },
    { p: 'window', at: [-2.5, 1.5, 9.5], turn: 4, o: { w: 2.25, h: 1.75, frame: 'thin' } },
    { p: 'hedge', at: [5.5, 0, -10.75], o: { w: 4, d: 0.75, h: 0.75 } },
    { p: 'hedge', at: [-5.5, 0, -10.75], o: { w: 4, d: 0.75, h: 0.75 } },
  ],
};
export default recipe;
