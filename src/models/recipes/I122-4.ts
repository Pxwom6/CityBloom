import type { Recipe } from '../kit/recipe';

/**
 * The satellite works: a dish as wide as a street looks up from its round tower, with three little ones beside
 * it learning how.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I122-4',
  name: 'Satellite works',
  w: 24,
  d: 24,
  paint: {
    wall: 'mist',
    wall_alt: 'navy',
    roof: 'navy',
    accent: 'tomato',
    sign: 'yellow',
    awning: 'red',
    door: 'tomato',
    metal: 'steel',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, 10], o: { w: 22, d: 4, of: 'asphalt', layer: 1 } },
    { p: 'ground', at: [0, 0, -10], o: { w: 8, d: 4, of: 'paving', layer: 1 } },

    // The tower and its dish.
    { p: 'turret', at: [0, 0, -2], o: { r: 5, h: 7, sides: 12, skin: 'wall' } },
    { p: 'turret_band', at: [0, 6.6, -2], o: { r: 5, h: 0.6, out: 0.3, sides: 12, skin: 'accent' } },
    { p: 'fac_sky_dish', at: [0, 7, -2], o: { r: 7, mount: 1.5 } },
    { p: 'door', at: [0, 0.05, -7], o: { w: 2.25, h: 3, leaves: 2, glass: 'full' } },
    { p: 'window', at: [0, 4, -7], o: { w: 2, h: 1.5 } },

    // Two wings.
    { p: 'block', at: [7.25, 0, 2], o: { w: 7.5, d: 11, h: 4.25, top: 'grass' } },
    { p: 'block', at: [-7.25, 0, 2], o: { w: 7.5, d: 11, h: 4.25, top: 'grass' } },
    { p: 'band', at: [7.25, 3.9, 2], o: { w: 7.5, d: 11, style: 'cornice', h: 0.6, out: 0.25 } },
    { p: 'band', at: [-7.25, 3.9, 2], o: { w: 7.5, d: 11, style: 'cornice', h: 0.6, out: 0.25 } },
    { p: 'ribbon', at: [7.75, 1, -3.5], o: { w: 5, h: 2.25, runs: 3, frame: 'deep' } },
    { p: 'ribbon', at: [-7.75, 1, -3.5], o: { w: 5, h: 2.25, runs: 3, frame: 'deep' } },
    { p: 'window', at: [11, 1, 2], turn: 6, o: { w: 2.25, h: 2.25, frame: 'deep' }, row: [3, 3] },
    { p: 'window', at: [-11, 1, 2], turn: 2, o: { w: 2.25, h: 2.25, frame: 'deep' }, row: [3, 3] },
    { p: 'roll_door', at: [7.25, 0.05, 7.5], turn: 4, o: { w: 3.5, h: 3.25, ribs: 4 } },
    { p: 'roll_door', at: [-7.25, 0.05, 7.5], turn: 4, o: { w: 3.5, h: 3.25, ribs: 4, role: 'metal' } },

    // The little ones.
    { p: 'fac_sky_dish', at: [8.5, 0, -8], o: { r: 1.75, mount: 1, horn: 'accent' } },
    { p: 'fac_sky_dish', at: [-8.5, 0, -8], o: { r: 1.75, mount: 1, horn: 'accent' } },
  ],
};
export default recipe;
