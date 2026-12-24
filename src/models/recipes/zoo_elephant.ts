import type { Recipe } from '../kit/recipe';
import { plot } from '../zooPlot';

/** A deep pool under a watering can as big as a shed, a dust bath, a beach ball, and a house with a door to match. */
const recipe: Recipe = {
  v: 1,
  id: 'zoo_elephant',
  name: 'The giant watering can',
  w: 32,
  d: 32,
  paint: {
    wall: 'apricot',
    wall_alt: 'stone',
    roof: 'terracotta',
    accent: 'sand',
    awning: 'red',
    sign: 'yellow',
    wood: 'oak',
    metal: 'verdigris',
    trim: 'snow',
    door: 'walnut',
  },
  pieces: [
    ...plot({ h: 1.5 }),
    { p: 'zoo_patch', at: [-5.5, 0.05, -5], o: { w: 15, d: 13, h: 0.15, look: 2 } },
    {
      p: 'civ_pond',
      at: [5.6, 0.05, 3.6],
      o: { w: 12.5, d: 11, path: 0, pads: 0, sides: 16, edge: 'wall_alt' },
    },
    { p: 'zoo_shower', at: [12.3, 0.05, 4.4], o: { h: 6.5, s: 3.25, skin: 'metal', rose: 'sign' } },
    { p: 'block', at: [-7.25, 0, 10.25], o: { w: 11, d: 6, h: 4.5, corner: 'cut', r: 0.75 } },
    {
      p: 'hip_roof',
      at: [-7.25, 4.5, 10.25],
      o: { w: 11, d: 6, corner: 'cut', r: 0.75, style: 'bell', rise: 3.5, eave: 0.9 },
    },
    { p: 'zoo_doorway', at: [-7.25, 0.1, 7.25], o: { w: 4, h: 3.75 } },
    { p: 'window', at: [-7.25, 1.75, 7.25], o: { w: 1, h: 1.25, top: 'arch' }, row: [2, 8.5] },
    {
      p: 'window',
      at: [-12.75, 1.75, 10.25],
      turn: 2,
      flip: true,
      o: { w: 1, h: 1.25, top: 'arch' },
      row: [2, 2.75],
    },
    { p: 'window', at: [-7.25, 1.75, 13.25], turn: 4, o: { w: 1, h: 1.25, top: 'arch' }, row: [3, 3] },
    { p: 'zoo_beachball', at: [-9.75, 0.1, -9.5], o: { r: 1.6 } },
    { p: 'zoo_rock', at: [3.25, 0.05, 11.5], o: { r: 1.75, h: 1.75, look: 3 } },
    { p: 'zoo_rock', at: [0.6, 0.05, 12.25], o: { r: 1, h: 1, look: 5 } },
    { p: 'zoo_feeder', at: [2.25, 0.05, -10.75], o: { h: 2.5, r: 1.25, basket: 'awning' } },
    { p: 'zoo_acacia', at: [11, 0.05, -10.5], o: { h: 6.5, r: 3, look: 2 } },
    { p: 'tree_spot', at: [11.5, 0, 12] },
    { p: 'tree_spot', at: [-12.25, 0, 2.5] },
  ],
};
export default recipe;
