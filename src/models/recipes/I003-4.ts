import type { Recipe } from '../kit/recipe';

/**
 * The cider orchard: the press house is a crate heaped with apples, and the trees they grew on stand before it.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I003-4',
  name: 'Cider orchard',
  w: 24,
  d: 24,
  paint: {
    wall: 'cream',
    wall_alt: 'brick',
    roof: 'pine',
    accent: 'tomato',
    awning: 'red',
    sign: 'yellow',
    door: 'teal',
    metal: 'steel',
    wood: 'larch',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24 } },
    { p: 'ground', at: [7, 0, -7], o: { w: 5, d: 10, of: 'paving', layer: 1 } },
    // The crate.
    { p: 'work_fruit_crate', at: [-4.75, 0, 3.5], o: { w: 12, d: 9.5, h: 5.5 } },
    { p: 'door', at: [-4.75, 0.05, -1.25], o: { w: 1.75, h: 2.75 } },
    { p: 'window', at: [-4.75, 1, -1.25], o: { w: 1.75, h: 1.75, bars: 'cross' }, row: [2, 6.5] },
    { p: 'window', at: [-10.75, 1, 3.5], turn: 2, o: { w: 1.75, h: 1.75, bars: 'cross' }, row: [2, 4] },
    { p: 'roll_door', at: [-4.75, 0.05, 8.25], turn: 4, o: { w: 3.5, h: 3.25, ribs: 4 } },
    // The barn it is pressed in.
    { p: 'block', at: [6.5, 0, 3], o: { w: 8.5, d: 10, h: 4.25 } },
    {
      p: 'house_roof',
      at: [6.5, 4.25, 3],
      o: { w: 8.5, d: 10, rise: 3.25, eave: 0.4, verge: 0.4, courses: 2 },
    },
    { p: 'barn_door', at: [6.5, 0.05, -2], o: { w: 3.25, h: 3.25 } },
    { p: 'round_window', at: [6.5, 5.25, -2], o: { r: 0.75 } },
    { p: 'window', at: [10.75, 1.25, 3], turn: 6, o: { w: 1.5, h: 1.75 }, row: [2, 4] },
    { p: 'door', at: [8, 0.05, 8], turn: 4, o: { w: 1.5, h: 2.5, glass: 'none' } },
    { p: 'fac_flue', at: [4.5, 0, 9.5], o: { r: 0.9, h: 11.5, bands: 1, skin: 'wall_alt', band: 'trim' } },
    { p: 'barrels', at: [8.5, 0, 9.5], o: { n: 3 } },
    // The orchard.
    { p: 'work_fruit_tree', at: [-3.75, 0, -5.5], o: { n: 4 }, row: [4, 4] },
    { p: 'work_fruit_tree', at: [-3.75, 0, -9.5], o: { n: 4 }, row: [3, 4] },
  ],
};
export default recipe;
