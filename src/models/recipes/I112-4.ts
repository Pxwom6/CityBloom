import type { Recipe } from '../kit/recipe';

/**
 * The chair works: a chair for a giant stands in the crook of the building, higher than its roof.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I112-4',
  name: 'Chair works',
  w: 24,
  d: 24,
  paint: {
    wall: 'lagoon',
    wall_alt: 'white',
    roof: 'sunflower',
    accent: 'tomato',
    sign: 'yellow',
    awning: 'navy',
    door: 'tomato',
    metal: 'gunmetal',
    wood: 'larch',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'asphalt' } },

    // The long hall, and the wing that comes forward.
    { p: 'block', at: [0, 0, 5], o: { w: 22, d: 10, h: 5 } },
    {
      p: 'fac_shed_roof',
      at: [0, 5, 5],
      turn: 2,
      o: { w: 10, d: 22, rise: 3, eave: 0.4, verge: 0.4, seams: 7 },
    },
    { p: 'block', at: [6.5, 0, -5], o: { w: 9, d: 10, h: 5 } },
    { p: 'fac_shed_roof', at: [6.5, 5, -3], o: { w: 9, d: 14, rise: 2.75, eave: 0.4, verge: 0.4, seams: 4 } },
    { p: 'band', at: [6.5, 0, -5], o: { w: 9, d: 10, style: 'plinth', h: 0.9, out: 0.15, skin: 'wall_alt' } },
    { p: 'roll_door', at: [6.5, 0.05, -10], o: { w: 4, h: 3.75, ribs: 5 } },
    { p: 'round_window', at: [6.5, 6, -10], o: { r: 0.9 } },
    { p: 'window', at: [11, 1.5, -1], turn: 6, o: { w: 2.25, h: 2.25, bars: 'grid' }, row: [4, 4.5] },
    { p: 'window', at: [2, 1.5, -5], turn: 2, o: { w: 2.25, h: 2.25, bars: 'grid' }, row: [2, 4] },
    { p: 'door', at: [-2, 0.05, 0], o: { w: 1.75, h: 2.75, leaves: 2 } },
    { p: 'window', at: [-7, 1.5, 0], o: { w: 2.25, h: 2.25, bars: 'grid' }, row: [2, 3.5] },
    { p: 'window', at: [-11, 1.5, 5], turn: 2, o: { w: 2.25, h: 2.25, bars: 'grid' }, row: [2, 4] },
    { p: 'roll_door', at: [5, 0.05, 10], turn: 4, o: { w: 4, h: 3.75, ribs: 5, role: 'metal' } },
    { p: 'window', at: [-4, 1.5, 10], turn: 4, o: { w: 2.25, h: 2.25, bars: 'cross' }, row: [3, 4] },

    // The chair.
    { p: 'fac_giant_chair', at: [-5.75, 0, -5.75], o: { w: 5.5, h: 13, slats: 3 } },

    // Planks, and the leg of the next one.
    { p: 'fac_plank_stack', at: [-9, 0, 11], o: { w: 4, d: 1.5, n: 4 } },
    { p: 'crates', at: [10, 0, 11], o: { n: 3, size: 1 } },
  ],
};
export default recipe;
