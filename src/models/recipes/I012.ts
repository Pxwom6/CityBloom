import type { Recipe } from '../kit/recipe';

/**
 * The guitar maker: from the hills the workshop is a guitar lying on its back, strings and pegs and all, with a round
 * roof light where its hole is.
 */
const recipe: Recipe = {
  v: 1,
  id: 'I012',
  name: 'Guitar maker',
  w: 16,
  d: 24,
  paint: {
    wall: 'rose',
    wall_alt: 'white',
    roof: 'slate',
    accent: 'walnut',
    awning: 'red',
    sign: 'yellow',
    door: 'navy',
    metal: 'snow',
    wood: 'honey',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'paving' } },
    { p: 'work_guitar', at: [0, 0, 0.25], o: { w: 14, l: 22.75, h: 4.5 } },
    { p: 'door', at: [0, 0.05, -11.13], o: { w: 2.25, h: 3, leaves: 2, glass: 'over' } },
    { p: 'window', at: [7, 1.25, -7.4], turn: 6, o: { w: 1.75, h: 1.75 } },
    { p: 'window', at: [-7, 1.25, -7.4], turn: 2, o: { w: 1.75, h: 1.75 } },
    { p: 'window', at: [1.2, 1.25, 7], turn: 6, o: { w: 1.75, h: 1.75 } },
    { p: 'window', at: [-1.2, 1.25, 7], turn: 2, o: { w: 1.75, h: 1.75 } },
    { p: 'roll_door', at: [0, 0.05, 11.62], turn: 4, o: { w: 2.5, h: 3, ribs: 4 } },
    { p: 'fac_plank_stack', at: [-5, 0, 9.5], o: { w: 4, d: 1.75, n: 4 } },
    { p: 'fac_plank_stack', at: [-5, 0, 6.75], o: { w: 4, d: 1.5, n: 2, skin: 'accent' } },
    { p: 'flower_bed', at: [6.5, 0, -11], o: { w: 2, d: 1 } },
    { p: 'flower_bed', at: [-6.5, 0, -11], o: { w: 2, d: 1 } },
    { p: 'topiary', at: [5.5, 0, 8], o: { shape: 'ball', r: 1, h: 2.25, box: false } },
  ],
};
export default recipe;
