import type { Recipe } from '../kit/recipe';
import { plot } from '../zooPlot';

/** Red sand, gum trees, a tin shed and a tank: the outback, with a kiosk nearby. */
const recipe: Recipe = {
  v: 1,
  id: 'zoo_kangaroo',
  name: 'The outback',
  w: 32,
  d: 32,
  paint: {
    wall: 'mint',
    wall_alt: 'sand',
    roof: 'slate',
    accent: 'copper',
    awning: 'red',
    sign: 'yellow',
    wood: 'oak',
    metal: 'steel',
    trim: 'ivory',
    door: 'cocoa',
  },
  pieces: [
    ...plot({ of: 'accent', h: 1.75 }),
    { p: 'zoo_patch', at: [-5, 0.1, -7.5], o: { w: 9, d: 7, h: 0.15, skin: 'grass', look: 2 } },
    { p: 'zoo_patch', at: [8.5, 0.1, 1], o: { w: 7, d: 8, h: 0.15, skin: 'grass', look: 6 } },
    { p: 'block', at: [-6.5, 0, 10], o: { w: 9, d: 5, h: 2.75, skin: 'metal' } },
    {
      p: 'fac_shed_roof',
      at: [-6.5, 2.75, 10],
      turn: 2,
      o: { w: 5, d: 9, rise: 1.75, skin: 'awning', ends: 'metal', edge: 'trim', eave: 0.6, seams: 4 },
    },
    { p: 'zoo_doorway', at: [-8.25, 0.1, 7.5], o: { w: 2.5, h: 2.5 } },
    { p: 'window', at: [-4.25, 1, 7.5], o: { w: 1.25, h: 1, bars: 'cross' } },
    { p: 'window', at: [-6.5, 1, 12.5], turn: 4, o: { w: 1.25, h: 1, bars: 'cross' }, row: [2, 4] },
    { p: 'water_tank', at: [1.25, 0, 11], o: { r: 1.5, h: 2.5, legs: 2, skin: 'metal' } },
    { p: 'zoo_gum', at: [9, 0.05, 9.5], o: { h: 10, look: 2 } },
    { p: 'zoo_gum', at: [-11, 0.05, -11], o: { h: 7.5, look: 5 } },
    {
      p: 'civ_pond',
      at: [5.25, 0.05, -8.75],
      o: { w: 7, d: 5.5, path: 0, pads: 0, sides: 14, edge: 'accent' },
    },
    { p: 'zoo_rock', at: [11.25, 0.05, -10.5], o: { r: 2, h: 2.25, look: 2, skin: 'accent' } },
    { p: 'zoo_rock', at: [12, 0.05, -7], o: { r: 1.1, h: 1, look: 7, skin: 'accent' } },
    { p: 'zoo_mound', at: [-12, 0.05, 2.5], o: { h: 2.25, r: 0.75, n: 2 } },
    { p: 'zoo_log', at: [-1.5, 0.1, -11.5], o: { l: 3.5, r: 0.5 } },
  ],
};
export default recipe;
