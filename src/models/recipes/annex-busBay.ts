import type { Recipe } from '../kit/recipe';

/** The extra bay beside the giant bus: a small bus of the same paint, its nose to the road and a door for a mouth. */
const recipe: Recipe = {
  v: 1,
  id: 'annex-busBay',
  name: 'Little-bus bay',
  w: 9,
  d: 8,
  paint: {
    wall: 'ivory',
    roof: 'verdigris',
    accent: 'poppy',
    awning: 'lemon',
    sign: 'sunflower',
    door: 'verdigris',
    metal: 'coal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 9, d: 8, of: 'asphalt' } },
    {
      p: 'move_big_bus',
      at: [0, 0.05, 0.35],
      turn: 6,
      o: { l: 6.5, d: 7.5, h: 6.5, panes: 2, skin: 'awning', top: 'trim', band: 'accent', lamp: 'trim' },
    },
    { p: 'roll_door', at: [0, 0.05, -2.9], o: { w: 3.5, h: 3, ribs: 3 } },
  ],
};
export default recipe;
