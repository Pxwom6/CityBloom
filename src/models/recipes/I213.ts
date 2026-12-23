import type { Recipe } from '../kit/recipe';

/**
 * The balloon works: a bunch of balloons tied to the ridge has lifted the roof clean off the hall.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I213',
  name: 'Balloon works',
  w: 32,
  d: 32,
  paint: {
    wall: 'white',
    wall_alt: 'lagoon',
    roof: 'tomato',
    accent: 'poppy',
    awning: 'blue',
    sign: 'yellow',
    door: 'teal',
    metal: 'steel',
    wood: 'marigold',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 32, d: 32, of: 'asphalt' } },

    // The hall, and its roof.
    { p: 'block', at: [4.5, 0, -4], o: { w: 17, d: 17, h: 8, top: 'wood' } },
    { p: 'roof_kerb', at: [4.5, 8, -4], o: { w: 17, d: 17, h: 0.4, wide: 0.6 } },
    { p: 'crates', at: [0, 8, -9.5], o: { n: 3, size: 1.25, skin: 'awning' } },
    { p: 'crates', at: [9, 8, 1], o: { n: 3, size: 1.25, skin: 'accent' } },
    {
      p: 'fac_shed_roof',
      at: [4.5, 10.75, -4],
      o: { w: 17, d: 17, rise: 3.5, eave: 0.5, verge: 0.5, seams: 5, ends: 'wall' },
    },
    { p: 'column', at: [4.5, 8, -11.75], o: { r: 0.25, h: 3 }, row: [2, 15.5] },
    { p: 'column', at: [4.5, 8, 3.75], o: { r: 0.25, h: 3 }, row: [2, 15.5] },

    { p: 'tech_balloon', at: [4.5, 14.3, -4], o: { r: 2.25, up: 8.5, x: 0.25, z: 0.5, skin: 'awning' } },
    { p: 'tech_balloon', at: [4.5, 14.3, -4], o: { r: 2, up: 6, x: 3.75, z: 1.5, skin: 'sign' } },
    { p: 'tech_balloon', at: [4.5, 14.3, -4], o: { r: 2, up: 6.25, x: -3.75, z: 1, skin: 'accent' } },
    { p: 'tech_balloon', at: [4.5, 14.3, -4], o: { r: 2, up: 5.75, x: 1.75, z: -3, skin: 'door' } },
    { p: 'tech_balloon', at: [4.5, 14.3, -4], o: { r: 1.75, up: 4.5, x: -2.25, z: -3.75, skin: 'wood' } },
    { p: 'tech_balloon', at: [4.5, 14.3, -4], o: { r: 1.75, up: 4.75, x: -0.25, z: 4.25, skin: 'awning' } },

    { p: 'roll_door', at: [8, 0.05, -12.5], o: { w: 5.5, h: 5.5, ribs: 6 } },
    { p: 'door', at: [3, 0.05, -12.5], o: { w: 2.25, h: 3, leaves: 2, glass: 'full' } },
    { p: 'window', at: [-0.75, 1.25, -12.5], o: { w: 2.75, h: 2.5, frame: 'deep' } },
    { p: 'window', at: [1.25, 4.75, -12.5], o: { w: 2.75, h: 2, frame: 'deep' }, row: [2, 4] },
    { p: 'window', at: [13, 1.75, -4], turn: 6, o: { w: 3, h: 4.25, frame: 'deep' }, row: [4, 4] },
    { p: 'window', at: [-4, 1.75, -7.5], turn: 2, o: { w: 3, h: 4.25, frame: 'deep' }, row: [2, 4] },

    // The low halls round it.
    { p: 'block', at: [-9.5, 0, 0], o: { w: 10.5, d: 11, h: 5.5, skin: 'wall_alt' } },
    { p: 'parapet', at: [-9.5, 5.5, 0], o: { w: 10.5, d: 11, h: 0.6, skin: 'wall_alt' } },
    { p: 'skylight', at: [-9.5, 5.6, -2.5], o: { w: 4, d: 2.5, h: 1 } },
    { p: 'skylight', at: [-9.5, 5.6, 2.5], o: { w: 4, d: 2.5, h: 1 } },
    { p: 'roll_door', at: [-9.5, 0.05, -5.5], o: { w: 3.75, h: 3.75, ribs: 5 }, row: [2, 4.75] },
    { p: 'window', at: [-14.75, 1.5, 0], turn: 2, o: { w: 2.75, h: 2.25, frame: 'deep' }, row: [3, 3.5] },
    { p: 'block', at: [0, 0, 9.75], o: { w: 27, d: 9, h: 5.5, skin: 'wall_alt' } },
    { p: 'parapet', at: [0, 5.5, 9.75], o: { w: 27, d: 9, h: 0.6, skin: 'wall_alt' } },
    { p: 'solar_panel', at: [0, 5.6, 9.75], o: { w: 4.5, d: 3, tilt: 1 }, row: [4, 6] },
    { p: 'dock', at: [5, 0, 14.25], turn: 4, o: { w: 13, out: 1.5, h: 1 } },
    { p: 'roll_door', at: [5, 1, 14.25], turn: 4, o: { w: 3, h: 3.25, ribs: 4 }, row: [3, 4.25] },
    { p: 'window', at: [-7, 1.5, 14.25], turn: 4, o: { w: 2.75, h: 2.25, frame: 'deep' }, row: [3, 3.75] },
    { p: 'window', at: [13.5, 1.5, 9.75], turn: 6, o: { w: 2.75, h: 2.25, frame: 'deep' }, row: [2, 3.75] },

    // A few for sale at the gate.
    { p: 'hedge', at: [-9, 0, -14], o: { w: 9, d: 1, h: 0.75 } },
    { p: 'tree_spot', at: [-13, 0, -11] },
    { p: 'tree_spot', at: [-7, 0, -11] },
  ],
};
export default recipe;
