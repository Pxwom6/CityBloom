import type { Recipe } from '../kit/recipe';

/**
 * The tyre works: a tyre two storeys high stands over the door, and there are piles of tyres everywhere else.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I102-3',
  name: 'Tyre works',
  w: 16,
  d: 24,
  paint: {
    wall: 'periwinkle',
    wall_alt: 'white',
    roof: 'yellow',
    accent: 'coal',
    sign: 'yellow',
    awning: 'red',
    door: 'tomato',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'asphalt' } },

    // The front room, and the tyre upon it.
    { p: 'block', at: [0, 0, -7], o: { w: 14.5, d: 6, h: 3.75, skin: 'wall_alt', top: 'paving' } },
    { p: 'band', at: [0, 3.45, -7], o: { w: 14.5, d: 6, style: 'line', h: 0.35, out: 0.2, skin: 'metal' } },
    { p: 'fac_giant_tyre', at: [0, 3.75, -7.5], o: { r: 3.75, w: 2.25, hub: 'metal' } },
    { p: 'roll_door', at: [4.5, 0.05, -10], o: { w: 3.5, h: 3, ribs: 4 } },
    { p: 'roll_door', at: [-4.5, 0.05, -10], o: { w: 3.5, h: 3, ribs: 4 } },
    { p: 'door', at: [0, 0.05, -10], o: { w: 2, h: 2.75, leaves: 2, glass: 'full' } },

    // The hall behind.
    { p: 'block', at: [0, 0, 2.5], o: { w: 14.5, d: 13, h: 5.5 } },
    {
      p: 'fac_shed_roof',
      at: [0, 5.5, 2.5],
      turn: 2,
      o: { shape: 'arch', w: 13, d: 14.5, rise: 2.75, verge: 0.2, seams: 5 },
    },
    { p: 'window', at: [7.25, 2, 2.5], turn: 6, o: { w: 2.25, h: 2.25, bars: 'grid' }, row: [3, 4] },
    { p: 'window', at: [-7.25, 2, 2.5], turn: 2, o: { w: 2.25, h: 2.25, bars: 'grid' }, row: [3, 4] },
    { p: 'roll_door', at: [2, 0.05, 9], turn: 4, o: { w: 3.75, h: 4, ribs: 5, role: 'metal' } },
    { p: 'fac_flue', at: [-6, 0, 10], o: { r: 0.8, h: 15, skin: 'trim', band: 'awning' } },

    // Tyres.
    { p: 'fac_tyre_stack', at: [-3, 0, 10.4], o: { r: 0.8, thick: 0.5, n: 4 } },
    { p: 'fac_tyre_stack', at: [5.25, 0, 10.4], o: { r: 0.8, thick: 0.5, n: 5 }, row: [2, 1.8] },
    { p: 'fac_tyre_stack', at: [7, 0, -11], o: { r: 0.6, thick: 0.4, n: 3 } },
  ],
};
export default recipe;
