import type { Recipe } from '../kit/recipe';

/**
 * The airship works: a striped airship rests in its cradle along the roof, its nose out over the great door.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I123-5',
  name: 'Airship works',
  w: 24,
  d: 24,
  paint: {
    wall: 'white',
    wall_alt: 'mist',
    roof: 'teal',
    accent: 'navy',
    sign: 'yellow',
    awning: 'red',
    door: 'navy',
    metal: 'steel',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'asphalt' } },

    // The hangar.
    { p: 'block', at: [0, 0, 0.5], o: { w: 13, d: 19, h: 6.5, top: 'paving' } },
    { p: 'band', at: [0, 6.1, 0.5], o: { w: 13, d: 19, style: 'cornice', h: 0.7, out: 0.35 } },
    {
      p: 'fac_airship',
      at: [0, 6.5, 0.25],
      o: { l: 22.5, r: 3.75, legs: 2, skin: 'awning', fins: 'accent' },
    },
    { p: 'barn_door', at: [0, 0.05, -9], o: { w: 5.5, h: 5, brace: 'none', leaves: 2 } },
    { p: 'window', at: [4.75, 1.25, -9], o: { w: 1.75, h: 3 } },
    { p: 'window', at: [-4.75, 1.25, -9], o: { w: 1.75, h: 3 } },

    // A lean-to on either side, all glass.
    { p: 'block', at: [8.75, 0, 1.5], o: { w: 4.5, d: 15, h: 3.5 } },
    { p: 'block', at: [-8.75, 0, 1.5], o: { w: 4.5, d: 15, h: 3.5 } },
    { p: 'lean_roof', at: [8.75, 3.5, 1.5], turn: 6, o: { w: 15, d: 4.5, rise: 1.5, eave: 0.3, courses: 0 } },
    {
      p: 'lean_roof',
      at: [-8.75, 3.5, 1.5],
      turn: 2,
      o: { w: 15, d: 4.5, rise: 1.5, eave: 0.3, courses: 0 },
    },
    { p: 'ribbon', at: [11, 0.75, 1.5], turn: 6, o: { w: 13, h: 2.25, runs: 5, frame: 'deep' } },
    { p: 'ribbon', at: [-11, 0.75, 1.5], turn: 2, o: { w: 13, h: 2.25, runs: 5, frame: 'deep' } },
    { p: 'door', at: [8.75, 0.05, -6], o: { w: 2, h: 2.75, leaves: 2, glass: 'full' } },
    { p: 'window', at: [-8.75, 0.75, -6], o: { w: 2.25, h: 2.25 } },
    { p: 'roll_door', at: [0, 0.05, 10], turn: 4, o: { w: 4, h: 4.5, ribs: 5, role: 'metal' } },
    { p: 'window', at: [0, 1.5, 10], turn: 4, o: { w: 2, h: 2.25 }, row: [2, 8.5] },

    // The mast it ties up to.
    { p: 'column', at: [8.5, 0, -10], o: { r: 0.3, h: 8, skin: 'metal' } },
    { p: 'pennant', at: [8.5, 8, -10], o: { h: 2.25, w: 1.75, skin: 'sign' } },
    { p: 'crates', at: [-8.5, 0, -9.5], o: { n: 4, size: 1, skin: 'sign' } },
  ],
};
export default recipe;
