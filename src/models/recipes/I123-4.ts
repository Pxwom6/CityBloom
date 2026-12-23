import type { Recipe } from '../kit/recipe';

/**
 * The magnet works: a red horseshoe magnet stands on the roof with its bright ends in the air, and a car has
 * already been caught by the one in the yard.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I123-4',
  name: 'Magnet works',
  w: 24,
  d: 24,
  paint: {
    wall: 'white',
    wall_alt: 'navy',
    roof: 'navy',
    accent: 'tomato',
    sign: 'yellow',
    awning: 'blue',
    door: 'tomato',
    metal: 'steel',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'paving' } },

    // The works, and its blue tower room.
    { p: 'block', at: [0, 0, 1.5], o: { w: 21, d: 15, h: 5.5, corner: 'round', r: 3, top: 'grass' } },
    {
      p: 'band',
      at: [0, 5.1, 1.5],
      o: { w: 21, d: 15, corner: 'round', r: 3, style: 'cornice', h: 0.7, out: 0.35 },
    },
    { p: 'block', at: [0, 0, -3.5], o: { w: 9, d: 7, h: 7, skin: 'wall_alt', top: 'paving' } },
    { p: 'band', at: [0, 6.6, -3.5], o: { w: 9, d: 7, style: 'cornice', h: 0.7, out: 0.3 } },
    { p: 'fac_giant_magnet', at: [0, 7, -3.5], o: { w: 8, h: 9, thick: 2.5 } },

    { p: 'door', at: [0, 0.05, -7], o: { w: 2.75, h: 3.25, leaves: 2, glass: 'full' } },
    { p: 'ribbon', at: [0, 4, -7], o: { w: 7, h: 1.75, runs: 3, frame: 'deep' } },
    { p: 'ribbon', at: [6.1, 1.25, -6], o: { w: 2.75, h: 3, runs: 1, frame: 'deep' } },
    { p: 'ribbon', at: [-6.1, 1.25, -6], o: { w: 2.75, h: 3, runs: 1, frame: 'deep' } },
    { p: 'window', at: [10.5, 1.25, 1.5], turn: 6, o: { w: 2.25, h: 2.75, frame: 'deep' }, row: [3, 2.8] },
    { p: 'window', at: [-10.5, 1.25, 1.5], turn: 2, o: { w: 2.25, h: 2.75, frame: 'deep' }, row: [3, 2.8] },
    { p: 'dock', at: [0, 0, 9], turn: 4, o: { w: 10, out: 1.5, h: 1 } },
    { p: 'roll_door', at: [0, 1, 9], turn: 4, o: { w: 3.25, h: 3.25, ribs: 4 }, row: [2, 4.5] },
    { p: 'solar_panel', at: [0, 5.5, 5.5], o: { w: 4, d: 2.5, tilt: 1 }, row: [4, 4.5] },

    // A small one that has caught a car.
    { p: 'column', at: [9.25, 0, -9.5], o: { r: 0.3, h: 5.5, skin: 'metal' } },
    { p: 'fac_giant_magnet', at: [8, 3, -9.5], o: { w: 2.25, h: 2.5, thick: 0.75, over: true } },
    { p: 'fac_toy_car', at: [8, 1.7, -9.5], turn: 1, o: { l: 3, skin: 'sign' } },
    { p: 'hedge', at: [-8, 0, -9.5], o: { w: 5, d: 1, h: 0.75 } },
  ],
};
export default recipe;
