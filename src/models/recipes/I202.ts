import type { Recipe } from '../kit/recipe';

/**
 * The sardine cannery: a tin as big as a street corner, its lid rolled back on its key and five fish in it.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I202',
  name: 'Sardine cannery',
  w: 24,
  d: 32,
  paint: {
    wall: 'coral',
    wall_alt: 'white',
    roof: 'slate',
    accent: 'glass',
    awning: 'blue',
    sign: 'yellow',
    door: 'navy',
    metal: 'steel',
    wood: 'sunflower',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 32, of: 'asphalt' } },

    {
      p: 'tech_sardine_tin',
      at: [0.75, 0, -2.5],
      o: { w: 19, d: 22, h: 8.25, fish: 5, r: 3.5, tail: 'accent' },
    },

    // Three that went in head first: their tails show from the street.
    { p: 'again_diving_fish', at: [5.5, 7, -9], o: { h: 7, w: 6, belly: 'accent' } },
    { p: 'again_diving_fish', at: [-4.25, 7, -9.5], o: { h: 5.5, w: 5, belly: 'accent' } },
    { p: 'again_diving_fish', at: [1, 7, -3], turn: 1, o: { h: 6.5, w: 5.5, belly: 'accent' } },
    // Glass and doors in its label.
    { p: 'window', at: [0.75, 3.75, -13.6], o: { w: 2.5, h: 2, frame: 'deep' }, row: [4, 3] },
    { p: 'door', at: [0.75, 0.05, -13.6], o: { w: 2.25, h: 3, leaves: 2 } },
    { p: 'window', at: [10.35, 3.75, -2.5], turn: 6, o: { w: 2.5, h: 2, frame: 'deep' }, row: [5, 3] },
    { p: 'window', at: [-8.85, 3.75, -2.5], turn: 2, o: { w: 2.5, h: 2, frame: 'deep' }, row: [5, 3] },
    { p: 'roll_door', at: [4.75, 0.05, -13.6], o: { w: 3, h: 3, ribs: 4 } },
    { p: 'window', at: [-3.25, 1.25, -13.6], o: { w: 2.25, h: 1.75 } },

    // The boiler house behind, and boxes of tins at its dock.
    { p: 'block', at: [5, 0, 11.75], o: { w: 9.5, d: 5, h: 4.5, skin: 'wall_alt' } },
    {
      p: 'fac_shed_roof',
      at: [5, 4.5, 11.75],
      turn: 2,
      o: { w: 5, d: 9.5, rise: 1.5, eave: 0.3, verge: 0.3, seams: 5, ends: 'wall_alt' },
    },
    { p: 'dock', at: [5, 0, 14.25], turn: 4, o: { w: 7, out: 1.25, h: 1 } },
    { p: 'roll_door', at: [5, 1, 14.25], turn: 4, o: { w: 2.75, h: 2.75, ribs: 4 }, row: [2, 3.5] },
    { p: 'window', at: [9.75, 1.5, 11.75], turn: 6, o: { w: 2, h: 1.75, bars: 'cross' } },
    { p: 'roll_door', at: [-5, 0.05, 8.6], turn: 4, o: { w: 3.5, h: 3, ribs: 4 } },
    {
      p: 'smoke_stack',
      at: [-3, 0, 12],
      o: { r: 1.2, h: 20, base: 2.5, bands: 3, skin: 'trim', band: 'awning' },
    },
    {
      p: 'fac_tin_stack',
      at: [-8, 0, 13],
      o: { n: 3, tiers: 3, r: 0.7, h: 0.9, skin: 'metal', band: 'accent' },
    },
  ],
};
export default recipe;
