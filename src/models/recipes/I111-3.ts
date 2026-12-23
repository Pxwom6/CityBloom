import type { Recipe } from '../kit/recipe';

/** The jam works: a jar of jam three storeys tall, a cloth over its lid, in front of the hall that fills it. */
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
    { p: 'again_jam_jar', at: [-2.5, 0, -5.75], o: { r: 4.75, h: 13, jam: 'accent' } },
    { p: 'again_jam_jar', at: [5.25, 0, -8.5], o: { r: 1.75, h: 5, jam: 'sign' } },
    { p: 'block', at: [0, 0, 4.75], o: { w: 15, d: 11.5, h: 5 } },
    {
      p: 'fac_shed_roof',
      at: [0, 5, 4.75],
      turn: 2,
      o: { w: 11.5, d: 15, rise: 2.5, eave: 0.4, verge: 0.4, seams: 5 },
    },
    { p: 'awning', at: [5.25, 3.3, -1], o: { w: 4, out: 1.25, drop: 0.6, stripes: 7 } },
    { p: 'door', at: [5.25, 0.05, -1], o: { w: 2, h: 2.75, leaves: 2 } },
    { p: 'window', at: [7.5, 1.5, 4.75], turn: 6, o: { w: 2.25, h: 2.25, bars: 'grid' }, row: [3, 3.5] },
    { p: 'window', at: [-7.5, 1.5, 4.75], turn: 2, o: { w: 2.25, h: 2.25, bars: 'grid' }, row: [3, 3.5] },
    { p: 'dock', at: [2.5, 0, 10.5], turn: 4, o: { w: 7, out: 1.25, h: 1 } },
    { p: 'roll_door', at: [2.5, 1, 10.5], turn: 4, o: { w: 2.5, h: 2.75, ribs: 4 }, row: [2, 3.25] },
    { p: 'window', at: [-4, 1.5, 10.5], turn: 4, o: { w: 2, h: 2, bars: 'cross' }, row: [2, 3] },
    { p: 'crates', at: [6, 0, -4.75], o: { n: 3, size: 1.1 } },
  ],
};
export default recipe;
