import type { Recipe } from '../kit/recipe';

/** The nodding donkey: an oil pump that is a donkey, drinking from its well, a barrel for the oil beside it. */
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
    { p: 'ground', at: [0, 0, -3], o: { w: 21, d: 17, of: 'paving', layer: 1 } },
    { p: 'move_pump_donkey', at: [1, 0.1, -3], o: { s: 12 } },
    {
      p: 'tank',
      at: [6.5, 0, 7.5],
      o: { r: 3, h: 6, lid: 'flat', hoops: 2, sides: 8, skin: 'awning', hoop: 'sign' },
    },
    { p: 'move_yard_lamp', at: [-10.5, 0.05, -10.5], o: { h: 5.5, s: 1.25 } },
    { p: 'civ_flag', at: [-9.75, 0.05, 8.5], o: { h: 7, w: 2 } },
    { p: 'work_rail_fence', at: [0, 0.05, 11.25], o: { w: 22, n: 5, h: 1.5 } },
    { p: 'tree_spot', at: [-5.5, 0.05, 9.5] },
  ],
};
export default recipe;
