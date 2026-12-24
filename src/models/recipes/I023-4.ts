import type { Recipe } from '../kit/recipe';

/**
 * The telescope maker: a white telescope on three legs looks up over the roofs from the middle of the forecourt.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I023-4',
  name: 'Telescope maker',
  w: 24,
  d: 24,
  paint: {
    wall: 'white',
    wall_alt: 'navy',
    roof: 'slate',
    accent: 'plum',
    awning: 'blue',
    sign: 'yellow',
    door: 'navy',
    metal: 'gunmetal',
    wood: 'honey',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24 } },
    { p: 'ground', at: [-3.5, 0, -5], o: { w: 15, d: 13, of: 'paving', layer: 1 } },
    { p: 'work_telescope', at: [-3.5, 0.1, -4.75], turn: 1, o: { l: 17, r: 2.25, h: 7.5, spread: 5 } },
    // Its halls.
    { p: 'block', at: [0, 0, 7], o: { w: 21.5, d: 8.5, h: 6.5, top: 'grass' } },
    { p: 'band', at: [0, 6, 7], o: { w: 21.5, d: 8.5, style: 'line', h: 0.9, out: 0.2, skin: 'wall_alt' } },
    { p: 'block', at: [7.75, 0, -3.25], o: { w: 6, d: 12.5, h: 4.5, top: 'grass' } },
    {
      p: 'band',
      at: [7.75, 4, -3.25],
      o: { w: 6, d: 12.5, style: 'line', h: 0.8, out: 0.2, skin: 'wall_alt' },
    },
    { p: 'ribbon', at: [7.75, 0.6, -9.5], o: { w: 4.5, h: 3, runs: 2, frame: 'thin', role: 'shop_glass' } },
    { p: 'door', at: [4.75, 0.05, -5], turn: 2, o: { w: 2, h: 3, leaves: 2, glass: 'full' } },
    { p: 'door', at: [1.5, 0.05, 2.75], o: { w: 2.25, h: 3, leaves: 2, glass: 'full' } },
    { p: 'ribbon', at: [-5.25, 0.75, 2.75], o: { w: 9.5, h: 4, runs: 4, frame: 'thin', role: 'shop_glass' } },
    { p: 'ribbon', at: [10.75, 1.25, 0], turn: 6, o: { w: 16, h: 2, runs: 5, frame: 'thin' } },
    { p: 'ribbon', at: [-10.75, 1.5, 7], turn: 2, o: { w: 6, h: 2, runs: 2, frame: 'thin' } },
    { p: 'ribbon', at: [-4.5, 1.5, 11.25], turn: 4, o: { w: 10, h: 2, runs: 4, frame: 'thin' } },
    { p: 'roll_door', at: [5, 0.05, 11.25], turn: 4, o: { w: 4.5, h: 4, ribs: 5 } },
    { p: 'solar_panel', at: [0, 6.6, 5.5], o: { w: 8, d: 2 }, row: [2, 9.5] },
    { p: 'solar_panel', at: [0, 6.6, 8.75], o: { w: 8, d: 2 }, row: [2, 9.5] },
    { p: 'hedge', at: [-3.5, 0, -11], o: { w: 15, d: 1, h: 0.75 } },
  ],
};
export default recipe;
