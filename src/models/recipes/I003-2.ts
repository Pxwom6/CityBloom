import type { Recipe } from '../kit/recipe';

/**
 * The fish smokery: two fish as long as rowing boats hung on a rail to smoke, and the long smoke house behind them.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I003-2',
  name: 'Fish smokery',
  w: 16,
  d: 16,
  paint: {
    wall: 'periwinkle',
    wall_alt: 'white',
    roof: 'slate',
    accent: 'tomato',
    awning: 'blue',
    sign: 'yellow',
    door: 'tomato',
    metal: 'steel',
    wood: 'walnut',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'paving' } },
    { p: 'block', at: [0, 0, 2], o: { w: 14.5, d: 8, h: 4.75 } },
    { p: 'band', at: [0, 0, 2], o: { w: 14.5, d: 8, style: 'plinth', h: 0.9, skin: 'wall_alt' } },
    {
      p: 'fac_shed_roof',
      at: [0, 4.75, 2],
      turn: 2,
      o: { w: 8, d: 14.5, rise: 3, eave: 0.4, verge: 0.4, seams: 5 },
    },
    {
      p: 'fac_roof_monitor',
      at: [1.5, 7, 2],
      turn: 2,
      o: { w: 2.25, d: 8, h: 1.75, rise: 0.75, sunk: 0.75 },
    },
    { p: 'fac_flue', at: [-5.25, 0, 3.5], o: { r: 0.65, h: 11.5, bands: 1 } },
    {
      p: 'work_fish_rack',
      at: [-0.75, 0, -5.25],
      o: { n: 2, l: 6, h: 5.25, skin: 'sign', second: 'sign', fin: 'accent' },
    },
    { p: 'barn_door', at: [-2.75, 0.05, -2], o: { w: 3, h: 3.25 } },
    { p: 'door', at: [4, 0.05, -2], o: { w: 1.5, h: 2.75 } },
    { p: 'window', at: [6, 1.4, -2], o: { w: 1.25, h: 1.75, bars: 'cross' } },
    { p: 'window', at: [2, 1.4, -2], o: { w: 1.25, h: 1.75, bars: 'cross' } },
    { p: 'window', at: [7.25, 1.4, 2], turn: 6, o: { w: 1.5, h: 1.75, bars: 'cross' }, row: [2, 3.5] },
    { p: 'window', at: [-7.25, 1.4, 2], turn: 2, o: { w: 1.5, h: 1.75, bars: 'cross' }, row: [2, 3.5] },
    { p: 'round_window', at: [-7.25, 5.75, 2], turn: 2, o: { r: 0.75 } },
    { p: 'round_window', at: [7.25, 5.75, 2], turn: 6, o: { r: 0.75 } },
    { p: 'roll_door', at: [-3, 1, 6], turn: 4, o: { w: 3, h: 2.75, ribs: 4 }, row: [2, 6] },
    { p: 'dock', at: [0, 0, 6], turn: 4, o: { w: 11, out: 1.5, h: 1 } },
    { p: 'crates', at: [4.25, 0, -7], o: { n: 3, size: 0.9, skin: 'accent' } },
  ],
};
export default recipe;
