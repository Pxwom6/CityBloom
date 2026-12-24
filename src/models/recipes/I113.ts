import type { Recipe } from '../kit/recipe';

/**
 * The chocolate works: chocolate falls from bowl to bowl of a fountain on the roof, and has run down over the
 * eaves all round.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I113',
  name: 'Chocolate works',
  w: 24,
  d: 32,
  paint: {
    wall: 'blush',
    wall_alt: 'white',
    roof: 'cocoa',
    accent: 'marigold',
    sign: 'coral',
    awning: 'red',
    door: 'tomato',
    metal: 'steel',
    wood: 'cocoa',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 32, of: 'asphalt' } },

    // The front building, dipped in chocolate.
    { p: 'block', at: [0, 0, -6], o: { w: 21, d: 15, h: 7.5, top: 'wood' } },
    { p: 'band', at: [0, 6.5, -6], o: { w: 21, d: 15, style: 'cornice', h: 1, out: 0.4, skin: 'wood' } },
    { p: 'fac_drips', at: [0, 6.75, -13.5], o: { w: 21, drop: 2, out: 0.35, n: 9 } },
    { p: 'fac_drips', at: [10.5, 6.75, -6], turn: 6, o: { w: 15, drop: 2, out: 0.35, n: 6 } },
    { p: 'fac_drips', at: [-10.5, 6.75, -6], turn: 2, o: { w: 15, drop: 2, out: 0.35, n: 6 } },
    { p: 'fac_chocolate_fountain', at: [0, 7.5, -6], o: { r: 5, h: 9, tiers: 3 } },
    { p: 'window', at: [6.5, 1.5, -13.5], o: { w: 2, h: 3, top: 'round', bars: 'cross' }, row: [3, 3] },
    { p: 'window', at: [-6.5, 1.5, -13.5], o: { w: 2, h: 3, top: 'round', bars: 'cross' }, row: [3, 3] },
    { p: 'door', at: [0, 0.05, -13.5], o: { w: 2.5, h: 3.25, top: 'arch', leaves: 2 } },
    { p: 'awning', at: [0, 3.6, -13.5], o: { w: 4, out: 1.5, drop: 0.75, stripes: 7 } },
    { p: 'window', at: [10.5, 1.5, -6], turn: 6, o: { w: 2, h: 3, top: 'round' }, row: [4, 3.5] },
    { p: 'window', at: [-10.5, 1.5, -6], turn: 2, o: { w: 2, h: 3, top: 'round' }, row: [4, 3.5] },

    // The hall behind.
    { p: 'block', at: [0, 0, 6.5], o: { w: 21, d: 10, h: 5 } },
    {
      p: 'fac_shed_roof',
      at: [0, 5, 6.5],
      turn: 2,
      o: { w: 10, d: 21, rise: 2, eave: 0.3, verge: 0.3, seams: 6 },
    },
    { p: 'dock', at: [2, 0, 11.5], turn: 4, o: { w: 12, out: 1.75, h: 1 } },
    { p: 'roll_door', at: [2, 1, 11.5], turn: 4, o: { w: 3, h: 3, ribs: 4 }, row: [2, 5] },
    { p: 'barrels', at: [-8.5, 0, 14], o: { n: 5, skin: 'sign' } },
    { p: 'crates', at: [9.5, 0, 14.2], o: { n: 6, size: 1.1 } },
  ],
};
export default recipe;
