import type { Recipe } from '../kit/recipe';

/** The battery works: the hall is a battery on its side, its copper end to the road, with its charge alight down both flanks. */
const recipe: Recipe = {
  v: 1,
  id: 'I123-3',
  name: 'Battery works',
  w: 16,
  d: 24,
  paint: {
    wall: 'white',
    wall_alt: 'leaf',
    roof: 'white',
    accent: 'coal',
    sign: 'marigold',
    awning: 'leaf',
    door: 'leaf',
    metal: 'steel',
    wood: 'marigold',
    shop_glass: 'lemon',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'asphalt' } },
    { p: 'again_battery_hall', at: [0, 0, 1], o: { r: 7, l: 19, windows: 5 } },
    { p: 'door', at: [4, 0.05, -8.5], o: { w: 2.5, h: 2.75, leaves: 2, glass: 'full' } },
    { p: 'window', at: [-4, 0.75, -8.5], o: { w: 2.25, h: 2, frame: 'deep' } },
    { p: 'roll_door', at: [2.25, 0.05, 10.5], turn: 4, o: { w: 3.75, h: 3.75, ribs: 4 } },
    { p: 'window', at: [-2.5, 1.25, 10.5], turn: 4, o: { w: 2.25, h: 2, frame: 'deep' } },
    { p: 'fac_giant_battery', at: [6.25, 0, -10.25], o: { r: 1, h: 4.5, charge: 5 } },
    { p: 'crates', at: [-6, 0, -10.25], o: { n: 3, size: 1, skin: 'awning' } },
  ],
};
export default recipe;
