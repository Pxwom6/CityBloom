import type { Recipe } from '../kit/recipe';

/** The mountain of rubbish: everything anyone ever threw away, higher every month, and the digger that heaps it. */
const recipe: Recipe = {
  v: 1,
  id: 'landfill',
  name: 'Mountain of rubbish',
  w: 48,
  d: 48,
  paint: {
    wall: 'brick',
    wall_alt: 'stone',
    roof: 'verdigris',
    trim: 'snow',
    wood: 'cocoa',
    accent: 'oak',
    door: 'leaf',
    sign: 'sunflower',
    awning: 'tomato',
    metal: 'soot',
    asphalt: 'sand',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 48, d: 48, of: 'asphalt' } },
    { p: 'util_rubbish_heap', at: [2, 0, 0.5], o: { w: 40, d: 28, h: 14, bags: 24 } },
    { p: 'util_digger', at: [-19.5, 0.1, -13], turn: 7, o: { l: 9 } },
    { p: 'util_lodge', at: [17, 0, -18], o: { w: 7, d: 5, h: 3.5, windows: 2, knob: 'none' } },
    { p: 'util_bin_lorry', at: [3, 0.1, -18.5], turn: 6, o: { l: 8, skin: 'door' } },
    { p: 'work_rail_fence', at: [-12, 0, -23.5], o: { w: 22, h: 1.5, n: 6, skin: 'metal' } },
    { p: 'low_wall', at: [21, 0, -23.5], o: { w: 5, h: 1 } },
  ],
};
export default recipe;
