import type { Recipe } from '../kit/recipe';

/**
 * The lamp works: a light bulb as big as a house stands on the round front room, and burns all night.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I121',
  name: 'Lamp works',
  w: 16,
  d: 24,
  paint: {
    wall: 'white',
    wall_alt: 'navy',
    roof: 'lagoon',
    accent: 'navy',
    sign: 'yellow',
    awning: 'blue',
    door: 'navy',
    metal: 'steel',
    shop_glass: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'paving' } },

    // The hall.
    { p: 'block', at: [0, 0, 2.5], o: { w: 14.5, d: 13, h: 5 } },
    {
      p: 'fac_shed_roof',
      at: [0, 5, 2.5],
      o: { shape: 'slope', w: 14.5, d: 13, rise: 2.5, eave: 0.3, verge: 0.3, seams: 4, on: 'lights', n: 3 },
    },
    { p: 'window', at: [7.25, 2, 2.5], turn: 6, o: { w: 2.25, h: 2.5, frame: 'deep' }, row: [4, 2.8] },
    { p: 'window', at: [-7.25, 1.75, 2.5], turn: 2, o: { w: 2.25, h: 1.75, frame: 'deep' }, row: [4, 2.8] },
    { p: 'roll_door', at: [3, 0.05, 9], turn: 4, o: { w: 3.5, h: 3.5, ribs: 4 } },
    { p: 'ribbon', at: [-3, 1.75, 9], turn: 4, o: { w: 5, h: 1.75, runs: 2, frame: 'deep' } },

    // The front room and the bulb.
    { p: 'turret', at: [0, 0, -6], o: { r: 4.25, h: 4.5, sides: 8, skin: 'wall_alt' } },
    { p: 'turret_band', at: [0, 4.2, -6], o: { r: 4.25, h: 0.5, out: 0.25, sides: 8 } },
    { p: 'fac_giant_bulb', at: [0, 4.5, -6], o: { r: 3, sides: 10, foot: 'metal' } },
    { p: 'door', at: [0, 0.05, -10.25], o: { w: 2.25, h: 3, leaves: 2, glass: 'full' } },
    { p: 'window', at: [3, 1, -9], turn: 7, o: { w: 2.25, h: 2.5 } },
    { p: 'window', at: [-3, 1, -9], turn: 1, o: { w: 2.25, h: 2.5 } },

    // Small ones on posts, and a tidy front.
    { p: 'hedge', at: [6.25, 0, -8], o: { w: 2, d: 6, h: 0.75 } },
    { p: 'hedge', at: [-6.25, 0, -8], o: { w: 2, d: 6, h: 0.75 } },
    { p: 'crates', at: [-5.5, 0, 10.4], o: { n: 3, size: 1, skin: 'awning' } },
  ],
};
export default recipe;
