import type { Recipe } from '../kit/recipe';

/**
 * The moon base: three domes of triangles joined by tubes on a patch of grey ground with craters in it, a buggy
 * out for a drive and somebody waving. It is where they practise for the real one.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I223-4',
  name: 'Moon base',
  w: 32,
  d: 32,
  paint: {
    wall: 'white',
    wall_alt: 'white',
    roof: 'steel',
    accent: 'marigold',
    awning: 'blue',
    sign: 'blue',
    door: 'navy',
    metal: 'gunmetal',
    wood: 'mist',
    paving: 'mist',
    shop_glass: 'lagoon',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 32, d: 32, of: 'paving' } },

    // Three domes.
    { p: 'tech_geodesic', at: [6, 0, 3], o: { r: 8.5, n: 12, foot: 1.5 } },
    { p: 'tech_geodesic', at: [-9.5, 0, 7.5], o: { r: 5, n: 10, foot: 1 } },
    { p: 'tech_geodesic', at: [-8, 0, -6], o: { r: 4.25, n: 8, foot: 0.75, glass: 'all' } },

    // The tubes between them.
    { p: 'tech_tube_walk', at: [-3.25, 0, 5.5], turn: 2, o: { l: 7, r: 1.5, h: 3, hoops: 3 } },
    { p: 'tech_tube_walk', at: [-8.75, 0, 0.25], o: { l: 6.5, r: 1.5, h: 3, hoops: 3 } },

    // The way in, and the way out.
    { p: 'tech_tube_walk', at: [6, 0, -7], o: { l: 5, r: 2, h: 4, hoops: 2 } },
    { p: 'door', at: [6, 0.05, -9.5], o: { w: 2.25, h: 3, leaves: 2, glass: 'full' } },
    { p: 'block', at: [6, 0, 12.25], o: { w: 9, d: 4, h: 4.25 } },
    { p: 'parapet', at: [6, 4.25, 12.25], o: { w: 9, d: 4, h: 0.5 } },
    { p: 'roll_door', at: [6, 0.05, 14.25], turn: 4, o: { w: 4, h: 3.5, ribs: 5 } },
    { p: 'solar_panel', at: [6, 4.35, 12.25], o: { w: 7, d: 2.75, tilt: 1 } },

    // Outside.
    { p: 'tech_spaceman', at: [-2, 0, -11], o: { h: 6.5 } },
    { p: 'tech_moon_buggy', at: [12.25, 0, -11.5], turn: 1, o: { l: 5 } },
    { p: 'tech_crater', at: [0, 0, -3.5], o: { r: 2 } },
    { p: 'tech_crater', at: [-13, 0, -13], o: { r: 1.75 } },
    { p: 'tech_crater', at: [12.75, 0, -5.75], o: { r: 1.25 } },
    { p: 'tech_crater', at: [-1, 0, 11.5], o: { r: 2.25 } },
    { p: 'fac_sky_dish', at: [-13, 0, 0], o: { r: 2.25, mount: 2, horn: 'accent' } },
  ],
};
export default recipe;
