import type { Recipe } from '../kit/recipe';

/**
 * The lab that prints houses: one stands half done on its roof, a layer at a time, under the printer that is laying them.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I022-2',
  name: 'House printer lab',
  w: 16,
  d: 16,
  paint: {
    wall: 'white',
    wall_alt: 'lagoon',
    roof: 'slate',
    accent: 'teal',
    awning: 'red',
    sign: 'yellow',
    door: 'teal',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16 } },
    { p: 'ground', at: [0, 0, -6.5], o: { w: 6, d: 3, of: 'paving', layer: 1 } },
    { p: 'block', at: [0, 0, 1], o: { w: 14, d: 12, h: 3.75, top: 'paving' } },
    { p: 'band', at: [0, 3.35, 1], o: { w: 14, d: 12, style: 'line', h: 0.75, out: 0.2 } },
    {
      p: 'work_house_printer',
      at: [0, 3.85, 0.75],
      o: { w: 11.5, d: 9.5, h: 9.5, done: 8, skin: 'wall_alt', second: 'awning' },
    },
    { p: 'ribbon', at: [4, 0.6, -5], o: { w: 4.5, h: 2.5, runs: 2, frame: 'thin', role: 'shop_glass' } },
    { p: 'ribbon', at: [-4, 0.6, -5], o: { w: 4.5, h: 2.5, runs: 2, frame: 'thin', role: 'shop_glass' } },
    { p: 'door', at: [0, 0.05, -5], o: { w: 2, h: 2.75, leaves: 2, glass: 'full' } },
    { p: 'ribbon', at: [7, 1, 1], turn: 6, o: { w: 9, h: 1.75, runs: 3, frame: 'thin' } },
    { p: 'ribbon', at: [-7, 1, 1], turn: 2, o: { w: 9, h: 1.75, runs: 3, frame: 'thin' } },
    { p: 'roll_door', at: [2, 0.05, 7], turn: 4, o: { w: 3.5, h: 2.75, ribs: 4 } },
    { p: 'hedge', at: [5.5, 0, -7], o: { w: 4, d: 1, h: 0.75 } },
    { p: 'hedge', at: [-5.5, 0, -7], o: { w: 4, d: 1, h: 0.75 } },
  ],
};
export default recipe;
