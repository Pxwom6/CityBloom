import type { Recipe } from '../kit/recipe';
import { plot } from '../zooPlot';

/** A lagoon with an island, a pink pavilion and flowers as tall as the birds. */
const recipe: Recipe = {
  v: 1,
  id: 'zoo_flamingo',
  name: 'The pink lagoon',
  w: 32,
  d: 32,
  paint: {
    wall: 'blush',
    wall_alt: 'ivory',
    roof: 'slate',
    accent: 'sand',
    awning: 'red',
    sign: 'yellow',
    wood: 'larch',
    metal: 'flamingo',
    trim: 'snow',
    door: 'plum',
  },
  pieces: [
    ...plot({ board: 'trim', wall: 'trim', posts: 'metal', paw: 'awning' }),
    { p: 'zoo_patch', at: [0.5, 0.05, -1], o: { w: 24.5, d: 22, h: 0.15, look: 2, sides: 18 } },
    {
      p: 'civ_pond',
      at: [0.5, 0.1, -1.5],
      o: { w: 21, d: 18, path: 0, pads: 7, sides: 20, wavy: 0.15, edge: 'grass' },
    },
    { p: 'zoo_patch', at: [3.5, 0.1, 0.5], o: { w: 7.5, d: 6, h: 0.45, skin: 'grass', sides: 11, look: 3 } },
    { p: 'civ_palm', at: [4.75, 0.4, 1.25], o: { h: 7, r: 3 } },
    { p: 'civ_palm', at: [2.5, 0.4, 0], o: { h: 5, r: 2.25, lean: 1.25 } },
    {
      p: 'civ_bandstand',
      at: [-8.75, 0.05, 9],
      o: { r: 3.25, base: 0.5, h: 2.75, rise: 2.5, roof: 'metal', second: 'trim' },
    },
    { p: 'civ_flower', at: [9.5, 0.05, 11], o: { kind: 'tulip', h: 4, r: 1.1, skin: 'metal' } },
    { p: 'civ_flower', at: [11.5, 0.05, 9.5], o: { kind: 'daisy', h: 3, r: 1, petals: 8 } },
    {
      p: 'civ_flower',
      at: [7.5, 0.05, 12],
      o: { kind: 'daisy', h: 2.5, r: 0.9, petals: 8, skin: 'sign', heart: 'wood' },
    },
    { p: 'tree_spot', at: [-12, 0, -11.75] },
    { p: 'civ_palm', at: [11.75, 0.05, -11.5], o: { h: 6, r: 2.75 } },
  ],
};
export default recipe;
