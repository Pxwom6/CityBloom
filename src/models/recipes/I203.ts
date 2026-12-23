import type { Recipe } from '../kit/recipe';

/**
 * The shipyard: a ship on the stocks along the whole of its front, her bow and funnel done and her stern still
 * bare ribs, with a crane over her and the plate shop behind.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I203',
  name: 'Shipyard',
  w: 32,
  d: 32,
  paint: {
    wall: 'ivory',
    wall_alt: 'redbrick',
    roof: 'teal',
    accent: 'tomato',
    awning: 'yellow',
    sign: 'yellow',
    door: 'navy',
    metal: 'navy',
    wood: 'larch',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 32, d: 32, of: 'asphalt' } },

    { p: 'tech_ship', at: [-0.5, 0, -6.5], o: { l: 29, b: 8.5, h: 8.5, bare: 4 } },
    {
      p: 'fac_gantry',
      at: [10, 0, -6.5],
      turn: 2,
      o: { w: 13.5, h: 16, d: 5, beyond: 0.5, trolley: 6.75, rope: 5, skin: 'awning' },
    },

    // The plate shop: two bays of it.
    { p: 'block', at: [0, 0, 7.75], o: { w: 28, d: 12.5, h: 8 } },
    {
      p: 'band',
      at: [0, 0, 7.75],
      o: { w: 28, d: 12.5, style: 'plinth', h: 1.25, out: 0.2, skin: 'wall_alt' },
    },
    {
      p: 'fac_shed_roof',
      at: [7, 8, 7.75],
      o: { shape: 'arch', w: 14, d: 12.5, rise: 3.5, eave: 0, verge: 0.4, seams: 4 },
    },
    {
      p: 'fac_shed_roof',
      at: [-7, 8, 7.75],
      o: { shape: 'arch', w: 14, d: 12.5, rise: 3.5, eave: 0, verge: 0.4, seams: 4 },
    },
    { p: 'fac_fan_window', at: [7, 7.75, 1.5], o: { w: 8, foot: 0 } },
    { p: 'fac_fan_window', at: [-7, 7.75, 1.5], o: { w: 8, foot: 0 } },
    { p: 'roll_door', at: [7, 0.05, 1.5], o: { w: 7, h: 6, ribs: 6 } },
    { p: 'roll_door', at: [-7, 0.05, 1.5], o: { w: 7, h: 6, ribs: 6 } },
    { p: 'window', at: [14, 2.25, 7.75], turn: 6, o: { w: 2.25, h: 3.75, bars: 'grid' }, row: [3, 3.75] },
    { p: 'window', at: [-14, 2.25, 7.75], turn: 2, o: { w: 2.25, h: 3.75, bars: 'grid' }, row: [3, 3.75] },
    { p: 'roll_door', at: [7, 0.05, 14], turn: 4, o: { w: 5, h: 4.75, ribs: 5 } },
    { p: 'window', at: [-7, 2.25, 14], turn: 4, o: { w: 2.25, h: 3.75, bars: 'grid' }, row: [3, 3.75] },
    { p: 'fac_fan_window', at: [7, 7.75, 14], turn: 4, o: { w: 8, foot: 0 } },
    { p: 'fac_fan_window', at: [-7, 7.75, 14], turn: 4, o: { w: 8, foot: 0 } },

    // Steel plates for her other half.
    { p: 'fac_plank_stack', at: [11, 0, -14], o: { w: 6, d: 2, n: 3, thick: 0.4, skin: 'metal' } },
    { p: 'crates', at: [-12, 0, -14], o: { n: 4, size: 1.25 } },
  ],
};
export default recipe;
