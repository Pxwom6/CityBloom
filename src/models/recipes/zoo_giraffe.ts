import type { Recipe } from '../kit/recipe';
import { plot } from '../zooPlot';

/** A stable four storeys high with one storey in it, hay up a pole, and flat-topped trees. */
const recipe: Recipe = {
  v: 1,
  id: 'zoo_giraffe',
  name: 'The very tall stable',
  w: 32,
  d: 32,
  paint: {
    wall: 'honey',
    wall_alt: 'sand',
    roof: 'terracotta',
    accent: 'sand',
    awning: 'green',
    sign: 'yellow',
    wood: 'oak',
    metal: 'coal',
    trim: 'snow',
    door: 'walnut',
  },
  pieces: [
    ...plot({ h: 1.5, board: 'awning', paw: 'trim' }),
    { p: 'zoo_patch', at: [2, 0.05, -2], o: { w: 21, d: 17, h: 0.15, look: 4 } },
    { p: 'block', at: [9, 0, 10.25], o: { w: 5.5, d: 5, h: 8.5 } },
    { p: 'band', at: [9, 6.25, 10.25], o: { w: 5.5, d: 5, h: 0.35, skin: 'trim' } },
    { p: 'hip_roof', at: [9, 8.5, 10.25], o: { w: 5.5, d: 5, rise: 3.5, eave: 0.7, style: 'bell' } },
    { p: 'zoo_doorway', at: [9, 0.1, 7.75], o: { w: 2.75, h: 7.25 } },
    {
      p: 'window',
      at: [6.25, 6.5, 10.25],
      turn: 2,
      flip: true,
      o: { w: 1.25, h: 1.5, top: 'arch' },
      row: [2, 2.25],
    },
    { p: 'window', at: [11.75, 6.5, 10.25], turn: 2, o: { w: 1.25, h: 1.5, top: 'arch' }, row: [2, 2.25] },
    { p: 'window', at: [9, 6.5, 12.75], turn: 4, o: { w: 1.25, h: 1.5, top: 'arch' }, row: [2, 2.25] },
    { p: 'zoo_doorway', at: [9, 0.1, 12.75], turn: 4, o: { w: 2.25, h: 5 } },
    { p: 'zoo_feeder', at: [0.75, 0.05, -1.5], o: { h: 5.75, r: 1.5, basket: 'awning' } },
    {
      p: 'civ_pond',
      at: [-8.5, 0.05, 6.75],
      o: { w: 7.5, d: 6.5, path: 0, pads: 2, sides: 14, edge: 'wall_alt' },
    },
    { p: 'zoo_acacia', at: [-9.75, 0.05, -9.25], o: { h: 8, r: 3.75, look: 1 } },
    { p: 'zoo_acacia', at: [0, 0.05, 11.25], o: { h: 7, r: 3, look: 5 } },
    { p: 'zoo_rock', at: [11, 0.05, -9.75], o: { r: 1.75, h: 1.25, look: 4 } },
    { p: 'zoo_rock', at: [9, 0.05, -11.5], o: { r: 1, h: 0.75, look: 7 } },
    { p: 'tree_spot', at: [-12.25, 0, 12] },
  ],
};
export default recipe;
