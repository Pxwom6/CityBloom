import type { Recipe } from '../kit/recipe';

/** The giant claw machine: it picks rubbish from a pit as an arcade's grabber picks toys, and feeds it to a furnace. */
const recipe: Recipe = {
  v: 1,
  id: 'incinerator',
  name: 'Giant claw machine',
  w: 32,
  d: 40,
  paint: {
    wall: 'brick',
    wall_alt: 'stone',
    roof: 'verdigris',
    trim: 'snow',
    awning: 'tomato',
    sign: 'sunflower',
    accent: 'blue',
    door: 'leaf',
    wood: 'cocoa',
    metal: 'steel',
    shop_glass: 'marigold',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 32, d: 40, of: 'asphalt' } },
    { p: 'util_claw_machine', at: [6, 0, -4], o: { w: 16, d: 14, h: 21, base: 5, crown: 4 } },
    { p: 'civ_star', at: [6, 21, -4], o: { s: 5 } },
    // The furnace it feeds, and its chimney.
    { p: 'block', at: [-8.5, 0, -2], o: { w: 12, d: 13, h: 9 } },
    { p: 'fac_shed_roof', at: [-8.5, 9, -2], o: { shape: 'arch', w: 12, d: 13, rise: 3.5, seams: 4 } },
    { p: 'fac_fire_mouth', at: [-8.5, 0, -8.5], o: { w: 6, h: 6, out: 1, skin: 'metal' } },
    { p: 'window', at: [-14.5, 3, -2], turn: 2, o: { w: 2, h: 3.5, top: 'arch' }, row: [3, 3.75] },
    { p: 'window', at: [-8.5, 3, 4.5], turn: 4, o: { w: 2, h: 3.5, top: 'arch' }, row: [3, 3.5] },
    { p: 'util_striped_stack', at: [-8.5, 0, 6.5], o: { r: 2.5, h: 40, stripes: 3, stripe: 'sign' } },
    { p: 'util_bin_lorry', at: [6, 0.1, -15.5], turn: 6, o: { l: 7.5, skin: 'door' } },
  ],
};
export default recipe;
