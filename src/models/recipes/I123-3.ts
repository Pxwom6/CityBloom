import type { Recipe } from '../kit/recipe';

/**
 * The battery works: four batteries stand in a row down its side, each charged a little more than the last,
 * and light up at night.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I123-3',
  name: 'Battery works',
  w: 16,
  d: 24,
  paint: {
    wall: 'white',
    wall_alt: 'leaf',
    roof: 'white',
    accent: 'coal',
    sign: 'marigold',
    awning: 'leaf',
    door: 'leaf',
    metal: 'steel',
    shop_glass: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'asphalt' } },

    // The hall.
    { p: 'block', at: [2.75, 0, 0], o: { w: 9.5, d: 19, h: 7 } },
    {
      p: 'fac_shed_roof',
      at: [2.75, 7, 0],
      o: { shape: 'slope', w: 9.5, d: 19, rise: 2, eave: 0.3, verge: 0.3, seams: 0, on: 'solar', n: 4 },
    },
    { p: 'band', at: [2.75, 0, 0], o: { w: 9.5, d: 19, style: 'plinth', h: 1, out: 0.15, skin: 'wall_alt' } },
    { p: 'ribbon', at: [2.75, 4.25, -9.5], o: { w: 7.5, h: 2, runs: 3, frame: 'deep' } },
    { p: 'door', at: [5, 0.05, -9.5], o: { w: 2.25, h: 3, leaves: 2, glass: 'full' } },
    { p: 'ribbon', at: [1, 1.25, -9.5], o: { w: 4, h: 2, runs: 2, frame: 'deep' } },
    { p: 'window', at: [7.5, 4.25, 0], turn: 6, o: { w: 2.1, h: 2, frame: 'deep' }, row: [6, 2.7] },
    { p: 'window', at: [7.5, 1.25, 0], turn: 6, o: { w: 2.1, h: 2, frame: 'deep' }, row: [6, 2.7] },
    { p: 'roll_door', at: [4.25, 0.05, 9.5], turn: 4, o: { w: 3.25, h: 3.5, ribs: 4 } },
    { p: 'window', at: [0.25, 1.5, 9.5], turn: 4, o: { w: 2.25, h: 2 } },

    // The batteries, turned a little toward the road.
    { p: 'fac_giant_battery', at: [-5, 0, -8], turn: 0, o: { r: 1.9, h: 9.5, charge: 5 } },
    { p: 'fac_giant_battery', at: [-5, 0, -3], turn: 1, o: { r: 1.9, h: 9.5, charge: 4 } },
    { p: 'fac_giant_battery', at: [-5, 0, 2], turn: 1, o: { r: 1.9, h: 9.5, charge: 3 } },
    { p: 'fac_giant_battery', at: [-5, 0, 7], turn: 1, o: { r: 1.9, h: 9.5, charge: 2 } },
    { p: 'crates', at: [0, 0, 10.75], o: { n: 3, size: 1, skin: 'awning' } },
  ],
};
export default recipe;
