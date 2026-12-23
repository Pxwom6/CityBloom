import type { Recipe } from '../kit/recipe';

/**
 * The foundry: a furnace mouth that glows day and night with metal running out of it, under a tall sooty hall
 * whose roof is raised along its ridge to let the heat out.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I103-3',
  name: 'Foundry',
  w: 16,
  d: 24,
  paint: {
    wall: 'slate',
    wall_alt: 'brick',
    roof: 'marigold',
    accent: 'coal',
    sign: 'marigold',
    awning: 'red',
    door: 'tomato',
    metal: 'gunmetal',
    shop_glass: 'marigold',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'asphalt' } },

    // The hall.
    { p: 'block', at: [1.75, 0, 0], o: { w: 11.5, d: 16.5, h: 7.5 } },
    {
      p: 'band',
      at: [1.75, 0, 0],
      o: { w: 11.5, d: 16.5, style: 'plinth', h: 1.25, out: 0.2, skin: 'wall_alt' },
    },
    {
      p: 'fac_shed_roof',
      at: [1.75, 7.5, 0],
      o: { w: 11.5, d: 16.5, rise: 2.5, eave: 0.25, verge: 0.4, seams: 5 },
    },
    { p: 'fac_roof_monitor', at: [1.75, 9.6, 0], o: { w: 3, d: 13, h: 1.75, rise: 0.75, skin: 'wall_alt' } },

    // The furnace.
    { p: 'fac_fire_mouth', at: [3.75, 0, -8.25], o: { w: 4, h: 4.75, out: 1, pour: 2.5, skin: 'wall_alt' } },
    { p: 'pier', at: [-0.1, 0, -8.25], o: { w: 0.75, h: 7.5, out: 0.35, skin: 'wall_alt' } },
    { p: 'roll_door', at: [-2, 0.05, -8.25], o: { w: 2.5, h: 3.25, ribs: 4 } },
    { p: 'window', at: [-2, 4.5, -8.25], o: { w: 2.5, h: 2, bars: 'grid' } },
    { p: 'window', at: [7.5, 2.5, 0], turn: 6, o: { w: 2, h: 3.75, bars: 'grid' }, row: [4, 4] },
    { p: 'window', at: [-4, 4.5, -1.5], turn: 2, o: { w: 2, h: 2, bars: 'cross' }, row: [3, 3.75] },
    { p: 'roll_door', at: [3.5, 0.05, 8.25], turn: 4, o: { w: 4, h: 4.25, ribs: 5, role: 'metal' } },
    { p: 'window', at: [-1, 3, 8.25], turn: 4, o: { w: 2, h: 2, bars: 'cross' } },

    // Two chimneys and the duct that feeds them.
    {
      p: 'smoke_stack',
      at: [-6, 0, 1],
      o: { r: 1.1, h: 19, base: 3, bands: 2, skin: 'wall_alt', band: 'trim' },
    },
    {
      p: 'smoke_stack',
      at: [-6, 0, 5.25],
      o: { r: 1.1, h: 16, base: 3, bands: 1, skin: 'wall_alt', band: 'trim' },
    },

    // The yard: ore, coal, and bars of new metal.
    { p: 'heap', at: [-5.75, 0, -5], o: { w: 4, d: 4.5, h: 2, skin: 'accent' } },
    { p: 'fac_plank_stack', at: [-5.75, 0, -9.75], o: { w: 3, d: 2, n: 3, thick: 0.45, skin: 'sign' } },
    { p: 'fac_plank_stack', at: [5.5, 0, 10], o: { w: 4, d: 2, n: 3, thick: 0.45, skin: 'sign' } },
    { p: 'heap', at: [-4, 0, 10], o: { w: 5, d: 3, h: 1.75, skin: 'accent' } },
  ],
};
export default recipe;
