import type { Recipe } from '../kit/recipe';

/**
 * The weather lab: a cloud has settled on top of its tower, with the sun coming out behind and five drops still to
 * fall.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I223-2',
  name: 'Weather lab',
  w: 24,
  d: 24,
  paint: {
    wall: 'white',
    wall_alt: 'white',
    roof: 'steel',
    accent: 'poppy',
    awning: 'blue',
    sign: 'marigold',
    door: 'navy',
    metal: 'blue',
    wood: 'sunflower',
    trim: 'white',
    shop_glass: 'lagoon',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'grass' } },
    { p: 'ground', at: [0, 0, 9.75], o: { w: 24, d: 4.5, of: 'asphalt', layer: 1 } },

    // The tower and its cloud.
    { p: 'turret', at: [2.5, 0, -3], o: { r: 4.5, h: 15.5, sides: 12, skin: 'wall' } },
    { p: 'turret_band', at: [2.5, 5, -3], o: { r: 4.5, h: 0.4, out: 0.2, sides: 12, skin: 'metal' } },
    { p: 'turret_band', at: [2.5, 8.5, -3], o: { r: 4.5, h: 0.4, out: 0.2, sides: 12, skin: 'metal' } },
    { p: 'turret_band', at: [2.5, 12, -3], o: { r: 4.5, h: 0.4, out: 0.2, sides: 12, skin: 'metal' } },
    { p: 'window', at: [2.5, 5.75, -7.5], o: { w: 1.9, h: 2.25, frame: 'thin' }, up: [3, 3.5] },
    { p: 'window', at: [7, 5.75, -3], turn: 6, o: { w: 1.9, h: 2.25, frame: 'thin' }, up: [3, 3.5] },
    { p: 'window', at: [-2, 5.75, -3], turn: 2, o: { w: 1.9, h: 2.25, frame: 'thin' }, up: [3, 3.5] },
    { p: 'window', at: [2.5, 5.75, 1.5], turn: 4, o: { w: 1.9, h: 2.25, frame: 'thin' }, up: [3, 3.5] },
    { p: 'door', at: [2.5, 0.05, -7.5], o: { w: 2, h: 3, leaves: 2, glass: 'full' } },
    {
      p: 'tech_cloud',
      at: [1.25, 14.5, -2.5],
      o: { w: 17, d: 10.5, h: 7.25, drops: 7, fall: 3.5, gold: 'wood' },
    },

    // The low rooms round its foot.
    { p: 'block', at: [-1, 0, 3.75], o: { w: 19, d: 8.5, h: 4.5, corner: 'round', r: 1.5 } },
    { p: 'parapet', at: [-1, 4.5, 3.75], o: { w: 19, d: 8.5, h: 0.6, corner: 'round', r: 1.5 } },
    { p: 'solar_panel', at: [-5.5, 4.6, 5], o: { w: 6, d: 3.5, tilt: 1.25 } },
    { p: 'window', at: [-5.5, 1.25, -0.5], o: { w: 2.5, h: 2.25, frame: 'deep' }, row: [2, 3.5] },
    { p: 'window', at: [-10.5, 1.25, 3.75], turn: 2, o: { w: 2.5, h: 2.25, frame: 'deep' }, row: [2, 3] },
    { p: 'window', at: [8.5, 1.25, 4.5], turn: 6, o: { w: 2.5, h: 2.25, frame: 'deep' } },
    { p: 'roll_door', at: [2.5, 0.05, 8], turn: 4, o: { w: 4, h: 3.5, ribs: 5 } },
    { p: 'window', at: [-4.5, 1.25, 8], turn: 4, o: { w: 2.5, h: 2.25, frame: 'deep' }, row: [2, 3.5] },

    // What else tells the weather.
    { p: 'ground', at: [2.5, 0, -10.25], o: { w: 3.5, d: 3.5, of: 'paving', layer: 1 } },
    { p: 'pennant', at: [-8, 0, -6], o: { h: 5, w: 2, skin: 'accent' } },
    { p: 'hedge', at: [-6.5, 0, -10.5], o: { w: 8, d: 1.25, h: 0.9 } },
    { p: 'tree_spot', at: [9.75, 0, -9] },
  ],
};
export default recipe;
