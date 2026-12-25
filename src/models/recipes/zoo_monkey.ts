import type { Recipe } from '../kit/recipe';
import { plot } from '../zooPlot';

/** Climbing frames in every colour, tyres to swing on, and bananas up a pole. */
const recipe: Recipe = {
  v: 1,
  id: 'zoo_monkey',
  name: 'The climbing frames',
  w: 32,
  d: 32,
  paint: {
    wall: 'lagoon',
    wall_alt: 'stone',
    roof: 'pine',
    accent: 'marigold',
    awning: 'red',
    sign: 'yellow',
    wood: 'oak',
    metal: 'teal',
    trim: 'snow',
    door: 'coal',
  },
  pieces: [
    ...plot({ h: 2, board: 'accent' }),
    { p: 'zoo_patch', at: [2.5, 0.05, 2], o: { w: 20, d: 18, h: 0.15, look: 5, skin: 'wood' } },
    { p: 'zoo_climb', at: [6, 0.1, 6.5], o: { w: 9, d: 4, h: 7.5, decks: 3 } },
    {
      p: 'zoo_climb',
      at: [6.75, 0.1, -4.5],
      turn: 2,
      o: { w: 5.5, d: 3, h: 4.5, decks: 2, deck: 'metal', a: 'sign', b: 'accent' },
    },
    { p: 'zoo_swing', at: [-1.5, 0.1, -8.5], o: { w: 5, h: 5, skin: 'metal' } },
    { p: 'zoo_swing', at: [-3, 0.1, 9.25], o: { w: 4.5, h: 4.5, skin: 'awning' } },
    { p: 'zoo_feeder', at: [0.75, 0.05, 0.5], o: { h: 3, r: 1, basket: 'metal' } },
    { p: 'zoo_dome', at: [-10, 0.1, 9.75], o: { r: 2.75, h: 2.75, skin: 'wood', mouth: 'sign' } },
    { p: 'fac_tyre_stack', at: [11.25, 0.1, -11], o: { r: 1.1, n: 3, skin: 'metal' } },
    { p: 'civ_palm', at: [-11, 0.05, -10.5], o: { h: 7, r: 3 } },
    { p: 'civ_palm', at: [-8.75, 0.05, -11.75], o: { h: 5, r: 2.5, lean: 1 } },
    { p: 'civ_palm', at: [12, 0.05, 11.75], o: { h: 6.5, r: 2.75 } },
    {
      p: 'civ_pond',
      at: [-9, 0.05, 0.25],
      o: { w: 6.5, d: 6, path: 0, pads: 3, sides: 14, edge: 'wall_alt' },
    },
  ],
};
export default recipe;
