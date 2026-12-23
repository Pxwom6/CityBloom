import type { Recipe, Use } from '../kit/recipe';

/** The grandfather clock: a clock as tall as a tower block, its gold pendulum behind glass and a face for every side of town. */
const face = (x: number, z: number, turn: 0 | 2 | 4 | 6): Use => ({
  p: 'civ_clock',
  at: [x, 34, z],
  turn,
  o: { r: 3.75, out: 0.5, rim: 'sign', face: 'shop_glass' },
});

const recipe: Recipe = {
  v: 1,
  id: 'clocktower',
  name: 'Grandfather clock',
  w: 24,
  d: 24,
  paint: {
    wall: 'ivory',
    wall_alt: 'stone',
    wood: 'oak',
    accent: 'walnut',
    roof: 'verdigris',
    metal: 'verdigris',
    awning: 'red',
    sign: 'sunflower',
    door: 'navy',
    shop_glass: 'snow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'paving' } },
    { p: 'ground', at: [0, 0, 0], o: { w: 4, d: 4, of: 'grass', layer: 1 }, row: [2, 17] },

    // Its feet and its foot.
    { p: 'block', at: [0, 0, 0], o: { w: 14, d: 14, h: 1, skin: 'wall', top: 'paving' } },
    { p: 'block', at: [0, 1, 0], o: { w: 11, d: 11, h: 7.5, skin: 'wood' } },
    { p: 'band', at: [0, 1, 0], o: { w: 11, d: 11, style: 'plinth', h: 1.25, out: 0.5, skin: 'accent' } },
    { p: 'band', at: [0, 7.75, 0], o: { w: 11, d: 11, style: 'cornice', h: 1.25, out: 0.6, skin: 'accent' } },
    { p: 'door', at: [0, 1.25, -5.5], o: { w: 2.5, h: 4, top: 'round', glass: 'light', leaves: 2 } },
    { p: 'stairs', at: [0, 0, -7], o: { w: 5, n: 2, rise: 1 } },
    { p: 'window', at: [0, 3.25, -5.5], o: { w: 1.5, h: 3, top: 'arch', frame: 'moulded' }, row: [2, 6.5] },
    { p: 'window', at: [5.5, 3.25, 0], turn: 6, o: { w: 1.5, h: 3, top: 'arch' }, row: [2, 4] },
    { p: 'window', at: [-5.5, 3.25, 0], turn: 2, o: { w: 1.5, h: 3, top: 'arch' }, row: [2, 4] },
    { p: 'window', at: [0, 3.25, 5.5], turn: 4, o: { w: 1.5, h: 3, top: 'arch' }, row: [2, 4] },

    // Its waist, and the pendulum behind the glass.
    { p: 'block', at: [0, 8.5, 0], o: { w: 8, d: 8, h: 20, skin: 'wood' } },
    {
      p: 'hs_grand_window',
      at: [0, 10, -4],
      o: { w: 4.5, h: 17, storeys: 1, across: 1, wide: 0.5, skin: 'accent' },
    },
    { p: 'civ_pendulum', at: [0, 11.75, -4.35], o: { l: 13.5, r: 1.5 } },
    { p: 'window', at: [4, 11.5, 0], turn: 6, o: { w: 1.75, h: 3, top: 'arch' }, up: [3, 5.5] },
    { p: 'window', at: [-4, 11.5, 0], turn: 2, o: { w: 1.75, h: 3, top: 'arch' }, up: [3, 5.5] },
    { p: 'window', at: [0, 11.5, 4], turn: 4, o: { w: 1.75, h: 3, top: 'arch' }, up: [3, 5.5] },
    { p: 'pillars', at: [0, 8.5, -4], o: { w: 7.5, n: 2, r: 0.5, h: 20, skin: 'accent' } },

    // Its hood: gold pillars at the corners, a face on every side.
    { p: 'band', at: [0, 27.5, 0], o: { w: 8, d: 8, style: 'crown', h: 1.5, out: 1, skin: 'accent' } },
    { p: 'block', at: [0, 28.75, 0], o: { w: 10, d: 10, h: 10.5, skin: 'wood', top: 'wood' } },
    { p: 'band', at: [0, 28.75, 0], o: { w: 10, d: 10, style: 'line', h: 0.75, out: 0.4, skin: 'accent' } },
    { p: 'pillars', at: [0, 29.5, -5], o: { w: 9.75, n: 2, r: 0.5, h: 9, skin: 'metal' } },
    { p: 'pillars', at: [0, 29.5, 5], o: { w: 9.75, n: 2, r: 0.5, h: 9, skin: 'metal' } },
    face(0, -5, 0),
    face(5, 0, 6),
    face(-5, 0, 2),
    face(0, 5, 4),
    {
      p: 'band',
      at: [0, 38.25, 0],
      o: { w: 10, d: 10, style: 'cornice', h: 1.25, out: 0.8, skin: 'accent' },
    },

    // Its bonnet.
    {
      p: 'hat_roof',
      at: [0, 39.25, 0],
      o: { style: 'bell', w: 10, d: 10, rise: 4.5, eave: 0.5, courses: 0, skin: 'metal', edge: 'metal' },
    },
    { p: 'hs_finials', at: [0, 39.4, -4.9], o: { w: 9.8, n: 2, size: 2, skin: 'sign' } },
    { p: 'hs_finials', at: [0, 39.4, 4.9], o: { w: 9.8, n: 2, size: 2, skin: 'sign' } },
    { p: 'civ_ball', at: [0, 43, 0], o: { r: 1, sides: 8, skin: 'sign' } },

    // The square round it.
    { p: 'tree_spot', at: [8.5, 0, 0] },
    { p: 'tree_spot', at: [-8.5, 0, 0] },
    { p: 'tree_spot', at: [9, 0, 9] },
    { p: 'tree_spot', at: [-9, 0, 9] },
    { p: 'seat', at: [0, 0.05, -9.25], turn: 4, o: { w: 2, skin: 'accent' }, row: [2, 13] },
    { p: 'civ_flag', at: [0, 0.05, -10.5], o: { h: 9, w: 2.25 }, row: [2, 19] },
  ],
};
export default recipe;
