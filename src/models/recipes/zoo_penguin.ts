import type { Recipe } from '../kit/recipe';
import { plot } from '../zooPlot';

/** An icy pool, an igloo, and a slide everybody queues for. */
const recipe: Recipe = {
  v: 1,
  id: 'zoo_penguin',
  name: 'The ice slide',
  w: 32,
  d: 32,
  paint: {
    wall: 'white',
    wall_alt: 'mist',
    accent: 'shopglass',
    awning: 'blue',
    sign: 'yellow',
    wood: 'steel',
    metal: 'steel',
    trim: 'snow',
    door: 'navy',
  },
  pieces: [
    ...plot({ of: 'trim', posts: 'metal', board: 'awning', paw: 'trim' }),
    {
      p: 'civ_pond',
      at: [4.6, 0.05, -3.25],
      o: { w: 16.5, d: 14, path: 0, pads: 0, sides: 18, wavy: 0.1, edge: 'accent' },
    },
    { p: 'zoo_slide', at: [-7.25, 0.1, -3], o: { l: 7, h: 3, w: 2.25 } },
    { p: 'zoo_dome', at: [-6.5, 0.1, 8.75], o: { r: 3.25, h: 3 } },
    { p: 'zoo_rock', at: [9, 0.05, 9.5], o: { r: 3.25, h: 4, look: 2, skin: 'metal', top: 'trim' } },
    { p: 'zoo_rock', at: [4, 0.05, 10.75], o: { r: 2.25, h: 2.25, look: 5, skin: 'metal', top: 'trim' } },
    { p: 'zoo_rock', at: [11.75, 0.05, 6.5], o: { r: 1.25, h: 1.25, look: 8, skin: 'metal', top: 'trim' } },
    {
      p: 'zoo_patch',
      at: [8.25, 0.05, -4.5],
      o: { w: 4, d: 3, h: 0.45, skin: 'trim', sides: 9, wavy: 0.15 },
    },
    {
      p: 'zoo_patch',
      at: [1.25, 0.05, 0.25],
      o: { w: 2.25, d: 1.75, h: 0.4, skin: 'trim', sides: 7, wavy: 0.15, look: 4 },
    },
    { p: 'zoo_beachball', at: [-10.5, 0.1, -10.5], o: { r: 1 } },
    { p: 'civ_flag', at: [-6.5, 3, 8.75], o: { h: 2.5, w: 1.25, skin: 'awning' } },
  ],
};
export default recipe;
