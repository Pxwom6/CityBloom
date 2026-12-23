import type { Recipe } from '../kit/recipe';

/** The biscuit works: a pile of chocolate-chip biscuits as wide as the hall under it, a bite gone from the last, and a glass of milk. */
const recipe: Recipe = {
  v: 1,
  id: 'I113-4',
  name: 'Biscuit works',
  w: 24,
  d: 24,
  paint: {
    wall: 'lagoon',
    wall_alt: 'larch',
    roof: 'teal',
    accent: 'cocoa',
    sign: 'yellow',
    awning: 'red',
    door: 'teal',
    metal: 'steel',
    wood: 'crust',
    shop_glass: 'shopglass',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'asphalt' } },
    { p: 'block', at: [1.5, 0, -0.75], o: { w: 18.5, d: 17.5, h: 6, top: 'paving' } },
    {
      p: 'band',
      at: [1.5, 0, -0.75],
      o: { w: 18.5, d: 17.5, style: 'plinth', h: 0.9, out: 0.15, skin: 'trim' },
    },
    { p: 'parapet', at: [1.5, 6, -0.75], o: { w: 18.5, d: 17.5, h: 0.75 } },
    { p: 'again_biscuits', at: [1.5, 6, -0.75], o: { r: 7.5, n: 4, thick: 2 } },
    { p: 'again_milk', at: [-9.25, 0, -7.75], o: { r: 2.4, h: 9 } },
    { p: 'window', at: [6.75, 1.5, -9.5], o: { w: 2.25, h: 2.75, bars: 'grid' }, row: [2, 3.5] },
    { p: 'window', at: [-4.25, 1.5, -9.5], o: { w: 2.25, h: 2.75, bars: 'grid' }, row: [2, 3.5] },
    { p: 'awning', at: [1.5, 3.4, -9.5], o: { w: 4.5, out: 1.5, drop: 0.75, stripes: 7 } },
    { p: 'door', at: [1.5, 0.05, -9.5], o: { w: 2.25, h: 2.9, leaves: 2 } },
    { p: 'window', at: [10.75, 1.5, -0.75], turn: 6, o: { w: 2.25, h: 2.75, bars: 'cross' }, row: [4, 4] },
    { p: 'window', at: [-7.75, 1.5, -0.75], turn: 2, o: { w: 2.25, h: 2.75, bars: 'cross' }, row: [4, 4] },
    { p: 'dock', at: [4.5, 0, 8], turn: 4, o: { w: 10, out: 1.75, h: 1 } },
    { p: 'roll_door', at: [4.5, 1, 8], turn: 4, o: { w: 3.25, h: 3.25, ribs: 4 }, row: [2, 4.5] },
    { p: 'window', at: [-4, 1.5, 8], turn: 4, o: { w: 2.25, h: 2.75, bars: 'cross' }, row: [2, 3.5] },
    { p: 'crates', at: [-9.5, 0, 9], o: { n: 5, size: 1.1, skin: 'awning' } },
  ],
};
export default recipe;
