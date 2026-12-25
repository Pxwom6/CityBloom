import type { Recipe } from '../kit/recipe';
import { plot } from '../zooPlot';

/** Four tall gum trees with a seat in every fork, and a hut where the leaves are kept. */
const recipe: Recipe = {
  v: 1,
  id: 'zoo_koala',
  name: 'The gum trees',
  w: 32,
  d: 32,
  paint: {
    wall: 'sky',
    wall_alt: 'stone',
    roof: 'slate',
    accent: 'teal',
    awning: 'green',
    sign: 'yellow',
    wood: 'larch',
    metal: 'steel',
    trim: 'ivory',
    door: 'walnut',
  },
  pieces: [
    ...plot({ board: 'awning', paw: 'trim' }),
    { p: 'zoo_patch', at: [1, 0.05, 0], o: { w: 19, d: 17, h: 0.15, skin: 'wood', look: 4, sides: 16 } },
    { p: 'zoo_gum', at: [6.5, 0.1, -4.5], o: { h: 9, seats: 3, look: 1 } },
    { p: 'zoo_gum', at: [-5.5, 0.1, -5.5], o: { h: 8, seats: 3, look: 4, seat: 'accent' } },
    { p: 'zoo_gum', at: [6, 0.1, 7], o: { h: 11, seats: 3, look: 6, seat: 'accent' } },
    { p: 'zoo_gum', at: [-11, 0.05, 2.5], o: { h: 7, look: 2 } },
    { p: 'block', at: [-6.5, 0, 9.75], o: { w: 7, d: 5, h: 2.75 } },
    { p: 'hip_roof', at: [-6.5, 2.75, 9.75], o: { w: 7, d: 5, rise: 2, eave: 0.7 } },
    { p: 'zoo_doorway', at: [-6.5, 0.1, 7.25], o: { w: 1.75, h: 2.25, rim: 'wood' } },
    { p: 'window', at: [-6.5, 1, 7.25], o: { w: 1, h: 1, bars: 'cross' }, row: [2, 4.75] },
    { p: 'window', at: [-6.5, 1, 12.25], turn: 4, o: { w: 1, h: 1, bars: 'cross' }, row: [2, 3] },
    { p: 'window', at: [-10, 1, 9.75], turn: 2, flip: true, o: { w: 1, h: 1, bars: 'cross' }, row: [2, 2] },
    { p: 'zoo_log', at: [0.5, 0.1, -10], o: { l: 4.5, r: 0.6 } },
    { p: 'zoo_feeder', at: [0.5, 0.1, 1], o: { h: 1.75, r: 0.9, hay: 'hedge', basket: 'accent' } },
    {
      p: 'civ_pond',
      at: [11, 0.05, 1.5],
      o: { w: 4, d: 4.5, path: 0, pads: 1, sides: 12, edge: 'wall_alt' },
    },
    { p: 'tree_spot', at: [12, 0, 12] },
    { p: 'tree_spot', at: [-12, 0, -11.5] },
  ],
};
export default recipe;
