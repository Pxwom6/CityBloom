import type { Recipe } from '../kit/recipe';

/**
 * The cement works: a mixer drum as big as a house turns out on the front, striped like a sweet, and a belt
 * climbs from the sand heap to the silos that feed it.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I202-3',
  name: 'Cement works',
  w: 24,
  d: 24,
  paint: {
    wall: 'sand',
    wall_alt: 'slate',
    roof: 'slate',
    accent: 'marigold',
    awning: 'blue',
    sign: 'waffle',
    door: 'navy',
    metal: 'gunmetal',
    wood: 'waffle',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'asphalt' } },

    // The mixer on its stand.
    { p: 'block', at: [4.75, 0, -4], o: { w: 11.5, d: 8, h: 2.5, skin: 'wall_alt', top: 'paving' } },
    { p: 'tech_mixer_drum', at: [4.75, 2.5, -3.75], o: { r: 4.25, l: 10.5, up: 5, lean: 0.35 } },
    { p: 'window', at: [2, 0.75, -8], o: { w: 2, h: 1.25 } },
    { p: 'window', at: [7.5, 0.75, -8], o: { w: 2, h: 1.25 } },

    // Silos of cement.
    {
      p: 'tank',
      at: [8, 0, 6.75],
      o: { r: 2.75, h: 14, lid: 'cone', hoops: 2, skin: 'trim', hoop: 'accent' },
    },
    {
      p: 'tank',
      at: [2, 0, 6.75],
      o: { r: 2.75, h: 14, lid: 'cone', hoops: 2, skin: 'trim', hoop: 'accent' },
    },

    // The house the belt climbs into.
    { p: 'block', at: [-6.5, 0, 5.75], o: { w: 9, d: 8.5, h: 11 } },
    {
      p: 'fac_shed_roof',
      at: [-6.5, 11, 5.75],
      o: { w: 9, d: 8.5, rise: 1.75, eave: 0.4, verge: 0.4, seams: 4 },
    },
    {
      p: 'tech_conveyor',
      at: [-6.5, 0, -2.75],
      o: { l: 9.5, low: 1.25, high: 8.25, w: 2, legs: 2, second: 'accent' },
    },
    { p: 'heap', at: [-7, 0, -8], o: { w: 7, d: 5.5, h: 3.25, skin: 'wood' } },
    { p: 'window', at: [-9.5, 1.5, 1.5], o: { w: 1.75, h: 2.25, bars: 'cross' }, up: [2, 4] },
    { p: 'door', at: [-3.5, 0.05, 1.5], o: { w: 1.5, h: 2.75 } },
    { p: 'window', at: [-3.5, 5.5, 1.5], o: { w: 1.75, h: 2.25, bars: 'cross' } },
    {
      p: 'window',
      at: [-11, 1.5, 5.75],
      turn: 2,
      o: { w: 2, h: 2.25, bars: 'cross' },
      row: [2, 3.75],
      up: [2, 4],
    },
    { p: 'window', at: [-2, 5.5, 4], turn: 6, o: { w: 2, h: 2.25, bars: 'cross' } },
    { p: 'roll_door', at: [-6.5, 0.05, 10], turn: 4, o: { w: 4, h: 4, ribs: 5 } },
    { p: 'window', at: [-6.5, 6, 10], turn: 4, o: { w: 2, h: 2.25, bars: 'cross' }, row: [2, 3.75] },
    { p: 'block', at: [5, 0, 8.5], o: { w: 5, d: 4.5, h: 4, skin: 'wall_alt', top: 'paving' } },
    { p: 'roll_door', at: [5, 0.05, 10.75], turn: 4, o: { w: 3, h: 3, ribs: 4 } },

    {
      p: 'smoke_stack',
      at: [-0.25, 0, 10],
      o: { r: 0.9, h: 20, base: 0, bands: 2, skin: 'metal', band: 'accent' },
    },
  ],
};
export default recipe;
