import type { Recipe } from '../kit/recipe';

/**
 * The toy works: a teddy bear sits on the roof of the porch with its feet over the edge, between two halls
 * painted like building blocks.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I112',
  name: 'Toy works',
  w: 24,
  d: 24,
  paint: {
    wall: 'pistachio',
    wall_alt: 'white',
    roof: 'coral',
    accent: 'tomato',
    sign: 'yellow',
    awning: 'red',
    door: 'periwinkle',
    metal: 'gunmetal',
    wood: 'oak',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24, of: 'asphalt' } },

    // Two halls and the porch between them.
    { p: 'block', at: [7.5, 0, 0], o: { w: 7.5, d: 18, h: 5.5 } },
    { p: 'block', at: [-7.5, 0, 0], o: { w: 7.5, d: 18, h: 5.5 } },
    { p: 'fac_shed_roof', at: [7.5, 5.5, 0], o: { w: 7.5, d: 18, rise: 3, eave: 0.3, verge: 0.4, seams: 5 } },
    {
      p: 'fac_shed_roof',
      at: [-7.5, 5.5, 0],
      o: { w: 7.5, d: 18, rise: 3, eave: 0.3, verge: 0.4, seams: 5 },
    },
    { p: 'block', at: [0, 0, 0.5], o: { w: 7.5, d: 15, h: 4, skin: 'wall_alt', top: 'paving' } },
    {
      p: 'band',
      at: [0, 3.7, 0.5],
      o: { w: 7.5, d: 15, style: 'cornice', h: 0.5, out: 0.25, skin: 'metal', which: 'front' },
    },
    { p: 'fac_giant_teddy', at: [0, 4, -3], o: { s: 10, bow: 'awning' } },

    // The fronts.
    { p: 'door', at: [0, 0.05, -7], o: { w: 2.75, h: 3, leaves: 2, glass: 'full' } },
    { p: 'roll_door', at: [7.5, 0.05, -9], o: { w: 3.75, h: 3.75, ribs: 4 } },
    { p: 'window', at: [-7.5, 1.25, -9], o: { w: 3.5, h: 2.5, bars: 'grid' } },
    { p: 'round_window', at: [7.5, 6.6, -9], o: { r: 0.9 } },
    { p: 'round_window', at: [-7.5, 6.6, -9], o: { r: 0.9 } },
    { p: 'window', at: [11.25, 1.5, 0], turn: 6, o: { w: 2.25, h: 2.25, bars: 'cross' }, row: [4, 4] },
    { p: 'window', at: [-11.25, 1.5, 0], turn: 2, o: { w: 2.25, h: 2.25, bars: 'cross' }, row: [4, 4] },
    { p: 'dock', at: [0, 0, 8], turn: 4, o: { w: 6, out: 1.5, h: 1 } },
    { p: 'roll_door', at: [0, 1, 8], turn: 4, o: { w: 3, h: 2.75, ribs: 4 } },
    { p: 'window', at: [7.5, 1.5, 9], turn: 4, o: { w: 2.25, h: 2.25, bars: 'cross' } },

    // Toys to go: a car, and a tower of blocks.
    { p: 'fac_toy_car', at: [3.75, 0, -10], turn: 1, o: { l: 3.25, skin: 'accent' } },
    { p: 'crates', at: [-4.5, 0, -10], o: { n: 3, size: 1.25, skin: 'awning' } },
    { p: 'crates', at: [-7.5, 0, 10.2], o: { n: 5, size: 1 } },
  ],
};
export default recipe;
