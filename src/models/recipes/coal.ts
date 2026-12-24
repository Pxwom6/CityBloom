import type { Recipe } from '../kit/recipe';

/** The sooty old giant: a grumpy brick boiler house with a fire in its mouth, soot on its brow and two chimneys. */
const recipe: Recipe = {
  v: 1,
  id: 'coal',
  name: 'Sooty old giant',
  w: 40,
  d: 48,
  paint: {
    wall: 'redbrick',
    wall_alt: 'brick',
    roof: 'slate',
    trim: 'oat',
    awning: 'tomato',
    sign: 'marigold',
    accent: 'rust',
    door: 'cocoa',
    wood: 'walnut',
    metal: 'soot',
    shop_glass: 'marigold',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 40, d: 48, of: 'asphalt' } },
    // The giant: his eyes, the soot hanging over them, and the fire he eats at.
    { p: 'block', at: [7, 0, 5], o: { w: 21, d: 17, h: 22, corner: 'cut', r: 2.5, top: 'metal' } },
    {
      p: 'band',
      at: [7, 20.5, 5],
      o: { w: 21, d: 17, corner: 'cut', r: 2.5, h: 1.5, out: 0.6, skin: 'metal' },
    },
    { p: 'fac_drips', at: [7, 22, -3.5], o: { w: 16, drop: 5, n: 7, skin: 'metal' } },
    { p: 'fac_drips', at: [7, 22, 13.5], turn: 4, o: { w: 16, drop: 5, n: 7, skin: 'metal' } },
    { p: 'fac_drips', at: [17.5, 22, 5], turn: 6, o: { w: 12, drop: 4, n: 5, skin: 'metal' } },
    { p: 'fac_drips', at: [-3.5, 22, 5], turn: 2, o: { w: 12, drop: 4, n: 5, skin: 'metal' } },
    { p: 'round_window', at: [7, 14.5, -3.5], o: { r: 2.5, bars: 'none' }, row: [2, 8] },
    { p: 'fac_fire_mouth', at: [7, 0, -3.5], o: { w: 8, h: 7, out: 1.5, skin: 'metal' } },
    { p: 'window', at: [7, 4, 13.5], turn: 4, o: { w: 2, h: 9, top: 'arch' }, row: [4, 4] },
    { p: 'window', at: [17.5, 4, 5], turn: 6, o: { w: 2, h: 9, top: 'arch' }, row: [3, 4] },
    { p: 'util_striped_stack', at: [11.5, 0, 18], o: { r: 4, h: 58, stripes: 3, foot: 'wall_alt' } },
    { p: 'util_striped_stack', at: [1, 0, 18], o: { r: 4, h: 50, stripes: 3, foot: 'wall_alt' } },
    // The hall where the turbines hum.
    { p: 'block', at: [-11.75, 0, -7], o: { w: 14, d: 17, h: 8, skin: 'wall_alt' } },
    {
      p: 'fac_shed_roof',
      at: [-11.75, 8, -7],
      o: { shape: 'arch', w: 14, d: 17, rise: 4, seams: 5, ends: 'wall_alt' },
    },
    { p: 'window', at: [-11.75, 1.75, -15.5], o: { w: 2, h: 5, top: 'arch' }, row: [2, 8.5] },
    { p: 'window', at: [-18.75, 1.75, -7], turn: 2, o: { w: 2, h: 5, top: 'arch' }, row: [4, 4] },
    { p: 'window', at: [-11.75, 1.75, 1.5], turn: 4, o: { w: 2, h: 5, top: 'arch' }, row: [2, 8] },
    { p: 'roll_door', at: [-11.75, 0, -15.5], o: { w: 4, h: 5, ribs: 5 } },
    // The coal, up the belt from its heap.
    { p: 'heap', at: [-13, 0, 14], o: { w: 12, d: 12, h: 6, skin: 'metal' } },
    { p: 'util_conveyor', at: [-14, 0, 9], turn: 2, o: { run: 11, from: 3.5, to: 15, w: 3, legs: 1 } },
    { p: 'fac_rail_track', at: [4, 0, -18], turn: 2, o: { l: 31, w: 2, n: 12 } },
    { p: 'util_coal_truck', at: [9, 0.2, -18], turn: 2, o: { l: 5.5 } },
    { p: 'util_coal_truck', at: [2.75, 0.2, -18], turn: 2, o: { l: 5.5 } },
    {
      p: 'util_lodge',
      at: [16, 0, -13],
      o: { w: 5, d: 4, h: 3.5, skin: 'wall_alt', knob: 'none', windows: 1 },
    },
  ],
};
export default recipe;
