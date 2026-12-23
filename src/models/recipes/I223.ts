import type { Recipe } from '../kit/recipe';

/**
 * The light lab: a white passage of light runs into a three-sided tower of glass, and comes out as six halls in
 * the colours of the rainbow. From above it is the whole experiment.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I223',
  name: 'Light lab',
  w: 32,
  d: 32,
  paint: {
    wall: 'white',
    wall_alt: 'plum',
    roof: 'sunflower',
    accent: 'poppy',
    awning: 'leaf',
    sign: 'blue',
    door: 'navy',
    metal: 'steel',
    wood: 'marigold',
    hedge: 'leaf',
    shop_glass: 'lagoon',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 32, d: 32, of: 'grass' } },
    { p: 'ground', at: [9, 0, 11.5], o: { w: 14, d: 9, of: 'asphalt', layer: 1 } },
    { p: 'ground', at: [5, 0, -11.75], o: { w: 5, d: 8.5, of: 'paving', layer: 1 } },

    // Daylight in …
    {
      p: 'tech_tube_walk',
      at: [11.75, 0, -2.5],
      turn: 2,
      o: { l: 7, r: 1.5, h: 3.25, hoops: 3, hoop: 'trim' },
    },
    // … and up over the lawn as it should be, so nobody can miss it …
    { p: 'again_rainbow', at: [-1.5, 0, -2.5], o: { w: 24, h: 19, band: 0.9, thick: 1.5 } },
    // … through the glass …
    { p: 'tech_prism', at: [5, 0, -3], o: { s: 13.5, h: 15, rows: 4, cols: 3, foot: 0.5 } },
    { p: 'door', at: [5, 0.05, -6.9], o: { w: 3, h: 3.25, leaves: 2, glass: 'full' } },
    // … and out in six colours.
    {
      p: 'tech_rainbow_fan',
      at: [-6.5, 0, 0],
      o: { l: 17, near: 3.5, wide: 24, aim: 1.5, low: 3, high: 6, step: 0.35 },
    },

    // The workshop behind, with its doors to the back.
    { p: 'block', at: [9.5, 0, 6.75], o: { w: 9, d: 6.5, h: 4.5 } },
    { p: 'parapet', at: [9.5, 4.5, 6.75], o: { w: 9, d: 6.5, h: 0.6 } },
    { p: 'solar_panel', at: [9.5, 4.6, 7], o: { w: 7, d: 3.5, tilt: 1.25 } },
    { p: 'roll_door', at: [9.5, 0.05, 10], turn: 4, o: { w: 4, h: 3.5, ribs: 5 } },
    { p: 'window', at: [14, 1.25, 6.75], turn: 6, o: { w: 2.5, h: 2.25, frame: 'deep' }, row: [2, 3] },
    { p: 'crates', at: [13.5, 0, 12], o: { n: 3, size: 1.1, skin: 'metal' } },

    { p: 'hedge', at: [12.5, 0, -14.5], o: { w: 6, d: 1.25, h: 0.9 } },
    { p: 'hedge', at: [-3, 0, -14.5], o: { w: 9, d: 1.25, h: 0.9 } },
    { p: 'tree_spot', at: [12.5, 0, -10] },
    { p: 'tree_spot', at: [-2.5, 0, -11.5] },
  ],
};
export default recipe;
