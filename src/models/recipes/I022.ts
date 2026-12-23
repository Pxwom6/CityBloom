import type { Recipe } from '../kit/recipe';

/**
 * The game studio: a game controller tipped up over a glass front, as if somebody were about to play with it.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I022',
  name: 'Game studio',
  w: 16,
  d: 24,
  paint: {
    wall: 'white',
    wall_alt: 'navy',
    roof: 'slate',
    accent: 'blue',
    awning: 'red',
    sign: 'yellow',
    door: 'navy',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24 } },
    { p: 'ground', at: [0, 0, -9], o: { w: 7, d: 6, of: 'paving', layer: 1 } },
    { p: 'block', at: [0, 0, 1.5], o: { w: 12.5, d: 17, h: 5, corner: 'round', r: 2, top: 'grass' } },
    {
      p: 'band',
      at: [0, 4.4, 1.5],
      o: { w: 12.5, d: 17, corner: 'round', r: 2, style: 'line', h: 0.7, out: 0.25, skin: 'wall_alt' },
    },
    { p: 'work_gamepad', at: [0, 5, -1.25], o: { w: 15.5, d: 11.5, h: 1.75, tilt: 3 } },
    { p: 'ribbon', at: [0, 0.6, -7], o: { w: 8, h: 3.25, runs: 4, frame: 'thin', role: 'shop_glass' } },
    { p: 'door', at: [0, 0.05, -7], o: { w: 2.25, h: 3.25, leaves: 2, glass: 'full' } },
    { p: 'ribbon', at: [6.25, 1.25, 1.5], turn: 6, o: { w: 11.5, h: 2, runs: 4, frame: 'thin' } },
    { p: 'ribbon', at: [-6.25, 1.25, 1.5], turn: 2, o: { w: 11.5, h: 2, runs: 4, frame: 'thin' } },
    { p: 'roll_door', at: [2, 0.05, 10], turn: 4, o: { w: 3.5, h: 3.25, ribs: 4 } },
    { p: 'window', at: [-2.5, 1.25, 10], turn: 4, o: { w: 2.5, h: 2, frame: 'thin' } },
    { p: 'hedge', at: [5.5, 0, -10.5], o: { w: 4, d: 1.25, h: 0.75 } },
    { p: 'hedge', at: [-5.5, 0, -10.5], o: { w: 4, d: 1.25, h: 0.75 } },
    { p: 'solar_panel', at: [0, 5.1, 7.5], o: { w: 9, d: 2.25 } },
  ],
};
export default recipe;
