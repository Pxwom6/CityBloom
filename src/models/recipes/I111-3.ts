import type { Recipe } from '../kit/recipe';

/**
 * The jam works: a jar of jam as tall as the hall, a cloth over its lid, three more for tanks, and a plain
 * hall with one long sloping roof.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I111-3',
  name: 'Jam works',
  w: 16,
  d: 24,
  paint: {
    wall: 'mint',
    wall_alt: 'plum',
    roof: 'rose',
    accent: 'tomato',
    sign: 'marigold',
    awning: 'red',
    door: 'tomato',
    metal: 'steel',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'asphalt' } },

    // The hall.
    { p: 'block', at: [2.25, 0, -1], o: { w: 10.5, d: 18, h: 4.25 } },
    {
      p: 'fac_shed_roof',
      at: [2.25, 4.25, -1],
      o: { shape: 'slope', w: 10.5, d: 18, rise: 2.75, eave: 0.4, verge: 0.4, seams: 6, on: 'lights', n: 3 },
    },
    { p: 'roll_door', at: [4.75, 0.05, -10], o: { w: 3.5, h: 3.25, ribs: 4 } },
    { p: 'emblem', at: [4.75, 4.6, -10.1], o: { shape: 'fruit', size: 2, skin: 'accent' } },
    { p: 'awning', at: [0, 3.1, -10], o: { w: 4.5, out: 1.25, drop: 0.6, stripes: 7 } },
    { p: 'door', at: [1.25, 0.05, -10], o: { w: 1.5, h: 2.5 } },
    { p: 'window', at: [-1, 1, -10], o: { w: 2, h: 1.75, bars: 'cross' } },
    { p: 'window', at: [7.5, 2.75, -1], turn: 6, o: { w: 2.5, h: 2.5, bars: 'grid' }, row: [5, 3.75] },
    { p: 'dock', at: [3, 0, 8], turn: 4, o: { w: 6, out: 1.5, h: 1 } },
    { p: 'roll_door', at: [4.4, 1, 8], turn: 4, o: { w: 2.5, h: 2.75, ribs: 4 } },
    { p: 'roll_door', at: [1.4, 1, 8], turn: 4, o: { w: 2.5, h: 2.75, ribs: 4 } },

    // The jars: one to see from the end of the road, and three for tanks.
    { p: 'fac_jam_jar', at: [-5.35, 0, -8], turn: 1, o: { r: 2.1, h: 7.25, jam: 'accent' } },
    { p: 'fac_jam_jar', at: [-5.25, 0, -3.5], turn: 2, o: { r: 1.05, h: 3.75, jam: 'sign' } },
    { p: 'fac_jam_jar', at: [-5.25, 0, -0.75], turn: 2, o: { r: 1.05, h: 3.75, jam: 'wall_alt' } },
    { p: 'fac_jam_jar', at: [-5.25, 0, 2], turn: 2, o: { r: 1.05, h: 3.75, jam: 'accent' } },

    // The yard.
    { p: 'crates', at: [-5.25, 0, 9.5], o: { n: 5, size: 1.1 } },
    { p: 'barrels', at: [-1.75, 0, 10], o: { n: 3, skin: 'sign' } },
  ],
};
export default recipe;
