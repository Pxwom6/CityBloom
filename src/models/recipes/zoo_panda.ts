import type { Recipe } from '../kit/recipe';
import { plot } from '../zooPlot';

/** A red pavilion in a bamboo garden, with a bridge over the water and a tyre to fall out of. */
const recipe: Recipe = {
  v: 1,
  id: 'zoo_panda',
  name: 'The bamboo garden',
  w: 32,
  d: 32,
  paint: {
    wall: 'ivory',
    wall_alt: 'stone',
    roof: 'pine',
    accent: 'meadow',
    awning: 'red',
    sign: 'yellow',
    wood: 'larch',
    metal: 'tomato',
    trim: 'snow',
    door: 'coal',
  },
  pieces: [
    ...plot({ board: 'awning', paw: 'trim', posts: 'metal' }),
    // The pavilion.
    { p: 'block', at: [-6, 0, 8.5], o: { w: 10, d: 7, h: 0.5, skin: 'wall_alt', top: 'paving' } },
    { p: 'pillars', at: [-6, 0.5, 5.75], o: { w: 8.5, n: 4, h: 3.25, r: 0.25, skin: 'metal' } },
    { p: 'pillars', at: [-6, 0.5, 11.25], o: { w: 8.5, n: 4, h: 3.25, r: 0.25, skin: 'metal' } },
    {
      p: 'hip_roof',
      at: [-6, 3.75, 8.5],
      o: { w: 9.5, d: 6.5, style: 'bell', rise: 1.75, eave: 1.1, courses: 2 },
    },
    { p: 'block', at: [-6, 5, 8.5], o: { w: 4, d: 2.75, h: 1.25, skin: 'metal' } },
    {
      p: 'hip_roof',
      at: [-6, 6.25, 8.5],
      o: { w: 4, d: 2.75, style: 'bell', rise: 2, eave: 0.9, courses: 2 },
    },
    { p: 'civ_ball', at: [-6, 8.1, 8.5], o: { r: 0.4, sides: 6, skin: 'sign' } },
    // The stream and its bridge.
    {
      p: 'civ_pond',
      at: [7, 0.05, 2.5],
      o: { w: 10, d: 8.5, path: 0, pads: 5, sides: 16, wavy: 0.15, edge: 'wall_alt' },
    },
    { p: 'civ_bridge', at: [7, 0.05, 2.5], o: { w: 10, d: 2, rise: 1.5, skin: 'metal', deck: 'wood' } },
    { p: 'zoo_swing', at: [-7.5, 0.1, -8], o: { w: 4.5, h: 4, skin: 'metal' } },
    { p: 'zoo_beachball', at: [8.75, 0.1, -9.75], o: { r: 1.1, a: 'metal', c: 'accent' } },
    { p: 'zoo_bamboo', at: [11, 0.05, 11], o: { n: 11, h: 6.5, r: 1.75 } },
    { p: 'zoo_bamboo', at: [6, 0.05, 11.5], o: { n: 9, h: 5.5, r: 1.5, look: 3 } },
    { p: 'zoo_bamboo', at: [2, 0.05, 12], o: { n: 7, h: 4.5, r: 1.25, look: 5 } },
    { p: 'zoo_bamboo', at: [-12, 0.05, 0], o: { n: 9, h: 6, r: 1.25, look: 2 } },
    { p: 'zoo_bamboo', at: [12, 0.05, -5], o: { n: 7, h: 5, r: 1.1, look: 7 } },
    { p: 'zoo_rock', at: [1.5, 0.05, 6.75], o: { r: 1.1, h: 1, look: 3, top: 'hedge' } },
    { p: 'zoo_rock', at: [-12, 0.05, -11.75], o: { r: 1.4, h: 1.25, look: 4, top: 'hedge' } },
  ],
};
export default recipe;
