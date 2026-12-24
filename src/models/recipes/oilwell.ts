import type { Recipe } from '../kit/recipe';

/** The nodding donkey: an oil pump that is a donkey, drinking from its well, with the oil it has found in barrels about the yard. */
const recipe: Recipe = {
  v: 1,
  id: 'oilwell',
  name: 'Nodding-donkey well',
  w: 24,
  d: 24,
  paint: {
    wall: 'ivory',
    wall_alt: 'stone',
    roof: 'verdigris',
    accent: 'periwinkle',
    awning: 'poppy',
    sign: 'sunflower',
    door: 'verdigris',
    metal: 'coal',
    wood: 'larch',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 24 } },
    { p: 'ground', at: [0, 0, -1], o: { w: 22, d: 20, of: 'paving', layer: 1 } },
    { p: 'move_pump_donkey', at: [0.5, 0.1, -1.5], o: { s: 12 } },
    { p: 'again_oil_barrel', at: [-8.25, 0.1, 5.5], o: { r: 2.5, h: 5.5 } },
    {
      p: 'again_oil_barrel',
      at: [7.75, 0.1, 5.75],
      o: { r: 1.25, h: 2.5, skin: 'roof', hoops: 0, drop: false },
    },
    {
      p: 'again_oil_barrel',
      at: [10, 0.1, 3.25],
      o: { r: 1.25, h: 2.5, skin: 'sign', hoops: 0, drop: false },
    },
    {
      p: 'again_oil_barrel',
      at: [9.75, 0.1, 7.5],
      o: { r: 1.25, h: 2.5, skin: 'accent', hoops: 0, drop: false },
    },
    { p: 'move_yard_lamp', at: [-10.25, 0.05, -10.25], o: { h: 5.5, s: 1.25 } },
    { p: 'civ_flag', at: [-9.25, 0.05, 10.25], o: { h: 7, w: 2 } },
    { p: 'hedge', at: [1.5, 0.05, 11.25], o: { w: 19, h: 1 } },
    { p: 'tree_spot', at: [-3.5, 0.05, 9.25] },
  ],
};
export default recipe;
