import type { Recipe } from '../../kit/recipe';

/** The magnet yard: a great yellow crane over boxes in every colour, a red horseshoe magnet on its rope, and a signal box. */
const recipe: Recipe = {
  v: 1,
  id: 'railfreight',
  name: 'Magnet-crane yard',
  w: 72,
  d: 36,
  paint: {
    wall: 'ivory',
    wall_alt: 'stone',
    roof: 'verdigris',
    accent: 'blue',
    awning: 'poppy',
    sign: 'sunflower',
    door: 'leaf',
    metal: 'gunmetal',
    wood: 'larch',
  },
  pieces: [
    { p: 'move_field', at: [0, 0, 0], o: { w: 72, d: 36, of: 'asphalt' } },
    { p: 'move_field', at: [0, 0, 15.5], o: { w: 72, d: 5, of: 'paving', up: 0.15 } },
    { p: 'move_line', at: [0, 0.1, 12.5], o: { l: 72, w: 0.5, skin: 'sign' } },

    // The crane, a box on its magnet, and the boxes under it.
    { p: 'move_goliath', at: [-6, 0, 8], o: { w: 36, d: 11, h: 18, beyond: 4, trolley: 22, rope: 3 } },
    { p: 'move_magnet', at: [-2, 9.5, 8], o: { s: 4.75 } },
    {
      p: 'move_box_pile',
      at: [-2, 6.5, 8],
      turn: 2,
      o: { n: 1, k: 1, high: 1, l: 9, w: 3.25, h: 3, from: 2 },
    },
    {
      p: 'move_box_pile',
      at: [-15, 0.1, 6.5],
      o: { n: 5, k: 1, high: 4, l: 9, w: 3.25, h: 3, how: 'steps' },
    },
    {
      p: 'move_box_pile',
      at: [3.5, 0.1, 5],
      turn: 2,
      o: { n: 2, k: 1, high: 1, l: 9, w: 3.25, h: 3, from: 1 },
    },
    {
      p: 'move_box_pile',
      at: [24.5, 0.1, 6],
      o: { n: 5, k: 1, high: 3, l: 9, w: 3.25, h: 3, how: 'pyramid', from: 1 },
    },
    {
      p: 'move_box_pile',
      at: [24.5, 0.1, -4],
      o: { n: 5, k: 1, high: 2, l: 9, w: 3.25, h: 3, how: 'ragged', from: 3 },
    },

    // The signal box, up on its brick foot, glass all round.
    { p: 'block', at: [-28, 0, -9], o: { w: 9, d: 7, h: 5 } },
    { p: 'move_field', at: [-28, 5, -9], o: { w: 11, d: 9, of: 'wood', up: 0.4 } },
    { p: 'block', at: [-28, 5.4, -9], o: { w: 9.5, d: 7.5, h: 3.5, skin: 'trim' } },
    { p: 'ribbon', at: [-28, 6.4, -12.75], o: { w: 9, h: 2, runs: 4, frame: 'flat' } },
    { p: 'ribbon', at: [-28, 6.4, -5.25], turn: 4, o: { w: 9, h: 2, runs: 4, frame: 'flat' } },
    { p: 'ribbon', at: [-32.75, 6.4, -9], turn: 2, o: { w: 7, h: 2, runs: 3, frame: 'flat' } },
    { p: 'ribbon', at: [-23.25, 6.4, -9], turn: 6, o: { w: 7, h: 2, runs: 3, frame: 'flat' } },
    { p: 'hip_roof', at: [-28, 8.9, -9], o: { w: 9.5, d: 7.5, rise: 3, eave: 0.8, courses: 1 } },
    { p: 'roll_door', at: [-28, 0.1, -12.5], o: { w: 4, h: 3.5, ribs: 3, role: 'accent' } },
    { p: 'civ_flag', at: [-28, 11.75, -9], o: { h: 5, w: 2.25 } },

    // Lorries waiting their turn.
    { p: 'move_lorry', at: [-12, 0.1, -9], o: { kind: 'box', l: 11, skin: 'awning', load: 'accent' } },
    { p: 'move_lorry', at: [-4, 0.1, -10], o: { kind: 'box', l: 11, skin: 'sign', load: 'awning' } },
    { p: 'move_lorry', at: [4, 0.1, -9], o: { kind: 'box', l: 11, skin: 'accent', load: 'sign' } },
    { p: 'hedge', at: [22, 0.1, -17], o: { w: 20, h: 1.25, d: 1 } },
    { p: 'tree_spot', at: [32.5, 0.1, -14] },
  ],
};
export default recipe;
