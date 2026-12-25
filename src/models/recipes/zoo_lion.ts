import type { Recipe } from '../kit/recipe';
import { plot } from '../zooPlot';

/** Pride rock, a ball of wool as big as a car, and one cardboard box. */
const recipe: Recipe = {
  v: 1,
  id: 'zoo_lion',
  name: 'Pride rock and a cardboard box',
  w: 32,
  d: 32,
  paint: {
    wall: 'honey',
    wall_alt: 'sand',
    accent: 'sand',
    awning: 'red',
    sign: 'yellow',
    wood: 'larch',
    metal: 'coal',
    trim: 'snow',
    door: 'cocoa',
    roof: 'terracotta',
  },
  pieces: [
    ...plot({ h: 2, board: 'awning', paw: 'trim' }),
    { p: 'zoo_patch', at: [1, 0.05, 1], o: { w: 23, d: 19, h: 0.15, look: 3 } },
    { p: 'zoo_rock', at: [6.5, 0.05, 8.25], o: { r: 4.75, h: 4, flat: 0.8, look: 1 } },
    { p: 'zoo_rock', at: [-0.5, 0.05, 9], o: { r: 3.75, h: 2.25, flat: 0.8, look: 3 } },
    { p: 'zoo_rock', at: [-5.75, 0.05, 9.75], o: { r: 2.5, h: 1, flat: 0.8, look: 6 } },
    { p: 'zoo_box', at: [-8.5, 0.05, -7.5], turn: 1, o: { w: 4.5, d: 3.75, h: 2 } },
    { p: 'zoo_wool', at: [3.25, 0.05, -9.25], o: { r: 1.5, line: 'sign' } },
    {
      p: 'civ_pond',
      at: [9.25, 0.05, -2.75],
      o: { w: 7, d: 6, path: 0, pads: 0, sides: 14, edge: 'wall_alt' },
    },
    { p: 'zoo_acacia', at: [-10.75, 0.05, 6.5], o: { h: 7, r: 3.25, look: 2 } },
    { p: 'zoo_acacia', at: [11.25, 0.05, -11], o: { h: 5.5, r: 2.5, look: 6 } },
    { p: 'zoo_log', at: [-3, 0.05, -11.5], o: { l: 4, r: 0.5 } },
  ],
};
export default recipe;
