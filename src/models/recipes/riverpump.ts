import type { Recipe } from '../kit/recipe';

/** The bucket wheel pier: a wheel at the water's edge that lifts the river into a tank, bucket by blue bucket. */
const recipe: Recipe = {
  v: 1,
  id: 'riverpump',
  name: 'Bucket wheel pier',
  w: 20,
  d: 20,
  paint: {
    wall: 'ivory',
    wall_alt: 'stone',
    roof: 'verdigris',
    trim: 'snow',
    accent: 'blue',
    wood: 'crust',
    sign: 'sunflower',
    door: 'blue',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, -3], o: { w: 20, d: 14, of: 'grass' } },
    { p: 'ground', at: [0, 0, 7], o: { w: 20, d: 6, of: 'water' } },
    { p: 'low_wall', at: [0, 0, 4], turn: 4, o: { w: 19.75, h: 0.5, skin: 'wall_alt' } },
    { p: 'util_bucket_wheel', at: [3.75, 0, 6.75], turn: 4, o: { r: 5, n: 10, trough: 5, seen: true } },
    { p: 'util_pier', at: [3.75, 0, 3.5], o: { l: 6, w: 3, h: 0.75, posts: 2, cap: 'none' } },
    {
      p: 'util_wash_pool',
      at: [-4.5, 0, 5.5],
      o: { r: 2.75, h: 7.5, arm: false, skin: 'wood', hoops: 2, bridge: 'trim' },
    },
    { p: 'util_lodge', at: [-5, 0, -3.5], o: { w: 6, d: 5, h: 3.5, rise: 2.5, windows: 2 } },
    { p: 'ground', at: [-6, 0, -8], o: { w: 1.75, d: 4, of: 'paving', layer: 1 } },
    { p: 'civ_flag', at: [1, 0.1, -8], o: { h: 7, w: 2 } },
    { p: 'tree_spot', at: [7.5, 0, -7] },
  ],
};
export default recipe;
