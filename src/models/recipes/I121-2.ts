import type { Recipe } from '../kit/recipe';

/**
 * The solar works: a round roof covered with panels on its sunny sides, a glass front, and a yellow sun over
 * the door.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I121-2',
  name: 'Solar works',
  w: 16,
  d: 24,
  paint: {
    wall: 'white',
    wall_alt: 'honey',
    roof: 'white',
    accent: 'sunflower',
    sign: 'yellow',
    awning: 'blue',
    door: 'marigold',
    metal: 'steel',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, -10], o: { w: 14, d: 4, of: 'paving', layer: 1 } },
    { p: 'ground', at: [0, 0, 10], o: { w: 14, d: 4, of: 'asphalt', layer: 1 } },

    { p: 'block', at: [0, 0, 0], o: { w: 14, d: 16, h: 3.5, skin: 'wall_alt' } },
    {
      p: 'fac_shed_roof',
      at: [0, 3.5, 0],
      o: { shape: 'arch', w: 14, d: 16, rise: 5, verge: 0.75, seams: 0, on: 'solar', n: 2 },
    },
    { p: 'fac_fan_window', at: [0, 3.6, -8], o: { w: 10, bars: 5 } },
    { p: 'ribbon', at: [4.25, 0.5, -8], o: { w: 4.5, h: 2.5, runs: 2, frame: 'thin' } },
    { p: 'ribbon', at: [-4.25, 0.5, -8], o: { w: 4.5, h: 2.5, runs: 2, frame: 'thin' } },
    { p: 'door', at: [0, 0.05, -8], o: { w: 2.25, h: 3, leaves: 2, glass: 'full' } },
    { p: 'window', at: [7, 1, 0], turn: 6, o: { w: 2.25, h: 1.75 }, row: [4, 3.5] },
    { p: 'window', at: [-7, 1, 0], turn: 2, o: { w: 2.25, h: 1.75 }, row: [4, 3.5] },
    { p: 'roll_door', at: [3, 0.05, 8], turn: 4, o: { w: 3, h: 3, ribs: 4 } },
    { p: 'fac_fan_window', at: [0, 3.6, 8], turn: 4, o: { w: 8, bars: 3 } },

    // The sun, on a post, and panels in the front garden.
    { p: 'column', at: [5.5, 0, -10], o: { r: 0.25, h: 5, skin: 'metal' } },
    { p: 'emblem', at: [5.5, 6, -10.2], o: { shape: 'star', size: 3, skin: 'accent' } },
    { p: 'solar_panel', at: [-4.75, 0, -10.25], o: { w: 4, d: 1.75, tilt: 1 } },
    { p: 'crates', at: [-4, 0, 10.25], o: { n: 5, size: 1, skin: 'awning' } },
  ],
};
export default recipe;
