import type { Recipe } from '../kit/recipe';

/**
 * The drone works: a drone with four rotors rests on its pad in the middle of a roof that is all lawn.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I122-3',
  name: 'Drone works',
  w: 16,
  d: 24,
  paint: {
    wall: 'white',
    wall_alt: 'navy',
    roof: 'teal',
    accent: 'marigold',
    sign: 'yellow',
    awning: 'red',
    door: 'marigold',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'paving' } },

    { p: 'block', at: [0, 0, -0.5], o: { w: 14.5, d: 18, h: 5.5, corner: 'cut', r: 2, top: 'grass' } },
    {
      p: 'band',
      at: [0, 5.1, -0.5],
      o: { w: 14.5, d: 18, corner: 'cut', r: 2, style: 'cornice', h: 0.75, out: 0.35 },
    },
    { p: 'turret_band', at: [0, 5.5, -1.5], o: { r: 6, h: 0.3, out: 0.3, sides: 12, skin: 'accent' } },
    { p: 'turret', at: [0, 5, -1.5], o: { r: 6, h: 0.75, sides: 12, skin: 'wall_alt' } },
    { p: 'fac_giant_drone', at: [0, 5.75, -1.5], o: { w: 12.5, skin: 'trim', ring: 'awning' } },

    { p: 'ribbon', at: [3.4, 1, -9.5], o: { w: 3.25, h: 3, runs: 2, frame: 'deep' } },
    { p: 'ribbon', at: [-3.4, 1, -9.5], o: { w: 3.25, h: 3, runs: 2, frame: 'deep' } },
    { p: 'door', at: [0, 0.05, -9.5], o: { w: 2.25, h: 3.25, leaves: 2, glass: 'full' } },
    { p: 'canopy', at: [0, 3.6, -9.5], o: { w: 3.5, out: 1.5, skin: 'accent' } },
    { p: 'window', at: [7.25, 1.5, -0.5], turn: 6, o: { w: 2.5, h: 2.25, frame: 'deep' }, row: [4, 3.1] },
    { p: 'window', at: [-7.25, 1.5, -0.5], turn: 2, o: { w: 2.5, h: 2.25, frame: 'deep' }, row: [4, 3.1] },
    { p: 'roll_door', at: [2.5, 0.05, 8.5], turn: 4, o: { w: 3.5, h: 3.75, ribs: 4 } },
    { p: 'window', at: [-2.5, 1.5, 8.5], turn: 4, o: { w: 2.25, h: 2.25 } },
    { p: 'crates', at: [-5, 0, 10.25], o: { n: 4, size: 1, skin: 'awning' } },
  ],
};
export default recipe;
