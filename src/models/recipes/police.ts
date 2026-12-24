import type { Recipe } from '../kit/recipe';

/** The blue-lamp lookout: an ivory station with a navy hat, and on its corner a round tower that is one great lamp. */
const recipe: Recipe = {
  v: 1,
  id: 'police',
  name: 'Blue-lamp lookout',
  w: 24,
  d: 24,
  paint: {
    wall: 'ivory',
    wall_alt: 'sky',
    accent: 'navy',
    awning: 'blue',
    sign: 'sunflower',
    door: 'blue',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'paving' } },
    { p: 'ground', at: [7.5, 0, 0], o: { w: 8, d: 24, of: 'asphalt', layer: 1 } },
    { p: 'ground', at: [-8.75, 0, -9.25], o: { w: 6, d: 4, of: 'grass', layer: 1 } },

    // The station.
    { p: 'block', at: [-5, 0, 0.5], o: { w: 13, d: 13, h: 7.25 } },
    {
      p: 'band',
      at: [-4.5, 0, 0.5],
      o: { w: 13, d: 13, style: 'plinth', h: 0.75, out: 0.2, skin: 'accent' },
    },
    { p: 'band', at: [-5, 3.6, 0.5], o: { w: 13, d: 13, h: 0.4, out: 0.15, skin: 'awning' } },
    {
      p: 'hat_roof',
      at: [-5, 7.25, 0.5],
      o: { w: 13, d: 13, rise: 3, eave: 0.45, thick: 0.4, courses: 2, skin: 'accent', edge: 'trim' },
    },

    // Its front: a gable with the city's shield and star, and the way in under it.
    { p: 'block', at: [-4.5, 0, -6.5], o: { w: 5.5, d: 2, h: 7 } },
    {
      p: 'fac_shed_roof',
      at: [-4.5, 7, -4.75],
      o: { w: 5.5, d: 5.5, rise: 2.5, eave: 0.4, skin: 'accent', ends: 'wall', edge: 'trim', seams: 0 },
    },
    {
      p: 'civ_badge',
      at: [-4.5, 6.2, -7.5],
      o: { shape: 'star', s: 2.25, back: 'shield', out: 0.4, skin: 'sign', under: 'accent' },
    },
    { p: 'door', at: [-4.5, 0.25, -7.5], o: { w: 2.25, h: 2.75, glass: 'light', leaves: 2, top: 'round' } },
    { p: 'stairs', at: [-4.5, 0, -7.5], o: { w: 4, n: 2, rise: 0.25 } },
    { p: 'awning', at: [-4.5, 3.9, -7.5], o: { w: 3.5, out: 1.25, stripes: 5, edge: 0.25, points: false } },

    // The lookout.
    { p: 'turret', at: [1.75, 0, -5.75], o: { r: 2.75, h: 11, skin: 'wall' } },
    { p: 'turret_band', at: [1.75, 0, -5.75], o: { r: 2.75, h: 0.75, out: 0.2, skin: 'accent' } },
    { p: 'turret_band', at: [1.75, 3.6, -5.75], o: { r: 2.75, h: 0.4, out: 0.15, skin: 'awning' } },
    { p: 'turret_band', at: [1.75, 7.4, -5.75], o: { r: 2.75, h: 0.4, out: 0.15, skin: 'awning' } },
    { p: 'window', at: [1.75, 4.75, -8.5], o: { w: 1.25, h: 2, frame: 'flat' }, up: [2, 3.6] },
    { p: 'turret_band', at: [1.75, 10.5, -5.75], o: { r: 2.75, h: 0.75, out: 0.5 } },
    { p: 'window', at: [4.5, 4.75, -5.75], turn: 6, o: { w: 1.25, h: 2, frame: 'flat' }, up: [2, 3.6] },
    {
      p: 'civ_lamp',
      at: [1.75, 11.1, -5.75],
      o: { r: 2.75, skin: 'awning', cage: 'accent', windows: true },
    },
    { p: 'civ_flag', at: [-9, 0.1, -9.75], o: { h: 7.5, w: 2.25 } },

    // Windows round it.
    { p: 'window', at: [-9.4, 1.25, -6], o: { w: 1.5, h: 1.75, frame: 'flat' }, up: [2, 3.4] },
    {
      p: 'window',
      at: [-11.5, 1.25, 0.5],
      turn: 2,
      o: { w: 1.5, h: 1.75, frame: 'flat' },
      row: [4, 3],
      up: [2, 3.4],
    },
    {
      p: 'window',
      at: [1.5, 1.25, 1.75],
      turn: 6,
      o: { w: 1.5, h: 1.75, frame: 'flat' },
      row: [3, 3],
      up: [2, 3.4],
    },
    { p: 'window', at: [-5, 4.65, 7], turn: 4, o: { w: 1.5, h: 1.75, frame: 'flat' }, row: [4, 3] },
    { p: 'roll_door', at: [-5, 0.1, 7], turn: 4, o: { w: 3, h: 2.75, ribs: 3 }, row: [2, 4] },

    // The forecourt.
    { p: 'civ_car', at: [7.5, 0.15, -4.5], o: { kind: 'patrol car', l: 4.25 } },
    { p: 'hedge', at: [-8.75, 0.1, -11.25], o: { w: 5.5, h: 0.75 } },
    { p: 'topiary', at: [-6.75, 0.1, -9], o: { shape: 'ball', r: 0.75, h: 1.75 } },
    { p: 'tree_spot', at: [-10, 0, 9.75] },
    { p: 'tree_spot', at: [-1.5, 0, 9.75] },
  ],
};
export default recipe;
