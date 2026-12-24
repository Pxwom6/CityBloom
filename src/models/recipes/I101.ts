import type { Recipe } from '../kit/recipe';

/**
 * The pottery: two bottle ovens, fire in their doors, beside a long low workshop with a warm tiled roof, and
 * the day's pots set out to dry in rows. One pot is as tall as the lorry.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I101',
  name: 'Pottery',
  w: 16,
  d: 24,
  paint: {
    wall: 'oat',
    wall_alt: 'redbrick',
    roof: 'terracotta',
    accent: 'copper',
    awning: 'navy',
    sign: 'marigold',
    door: 'teal',
    metal: 'coal',
    shop_glass: 'marigold',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'asphalt' } },

    // The workshop, its gable to the road.
    { p: 'block', at: [3.25, 0, -1], o: { w: 8.5, d: 17, h: 4.5 } },
    {
      p: 'band',
      at: [3.25, 0, -1],
      o: { w: 8.5, d: 17, style: 'plinth', h: 0.9, out: 0.15, skin: 'wall_alt' },
    },
    {
      p: 'fac_shed_roof',
      at: [3.25, 4.5, -1],
      o: { w: 8.5, d: 17, rise: 2.75, eave: 0.25, verge: 0.5, seams: 5, on: 'lights', n: 3 },
    },
    { p: 'barn_door', at: [3.25, 0.05, -9.5], o: { w: 3, h: 3.25 } },
    { p: 'window', at: [0.35, 1.5, -9.5], o: { w: 1.5, h: 2, top: 'arch', bars: 'cross' } },
    { p: 'window', at: [6.15, 1.5, -9.5], o: { w: 1.5, h: 2, top: 'arch', bars: 'cross' } },
    { p: 'round_window', at: [3.25, 5.35, -9.5], o: { r: 0.75, bars: 'cross' } },
    { p: 'window', at: [7.5, 1.5, -1], turn: 6, o: { w: 2, h: 1.75, bars: 'middle' }, row: [5, 3.2] },
    { p: 'roll_door', at: [3.25, 0.05, 7.5], turn: 4, o: { w: 3.5, h: 3.25, ribs: 4 } },

    // The ovens.
    { p: 'fac_bottle_kiln', at: [-4.4, 0, -2], o: { r: 2.75, h: 11, hoops: 3 } },
    { p: 'fac_bottle_kiln', at: [-4.65, 0, 5], o: { r: 2.5, h: 9.5, hoops: 2 } },

    // The yard.
    { p: 'fac_pot_row', at: [-6.1, 0, -10], o: { n: 1, rows: 1, s: 3, skin: 'awning' } },
    {
      p: 'fac_pot_row',
      at: [-2.75, 0, -9.7],
      o: { n: 3, rows: 2, s: 1.2, skin: 'accent', second: 'awning' },
    },
    { p: 'heap', at: [-5, 0, 10.4], o: { w: 4, d: 2, h: 1.25, skin: 'accent' } },
    { p: 'fac_pot_row', at: [1, 0, 10], o: { n: 3, rows: 2, s: 1, skin: 'awning', second: 'accent' } },
    { p: 'crates', at: [5.5, 0, 9.7], o: { n: 4, size: 1 } },
  ],
};
export default recipe;
