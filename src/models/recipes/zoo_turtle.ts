import type { Recipe } from '../kit/recipe';
import { plot } from '../zooPlot';

/** A beach, a warm pool, and a house that is a turtle's too. */
const recipe: Recipe = {
  v: 1,
  id: 'zoo_turtle',
  name: 'The shell on the beach',
  w: 32,
  d: 32,
  paint: {
    wall: 'pistachio',
    wall_alt: 'stone',
    roof: 'pine',
    accent: 'sand',
    awning: 'blue',
    sign: 'yellow',
    wood: 'leaf',
    metal: 'verdigris',
    trim: 'snow',
    door: 'pine',
  },
  pieces: [
    ...plot({ of: 'accent', posts: 'trim', board: 'awning', paw: 'trim' }),
    {
      p: 'civ_pond',
      at: [4, 0.05, -2.5],
      o: { w: 17, d: 15.5, path: 0, pads: 0, sides: 18, wavy: 0.15, edge: 'accent' },
    },
    { p: 'zoo_patch', at: [5.5, 0.05, -3], o: { w: 5, d: 4, h: 0.35, sides: 10 } },
    { p: 'zoo_dome', at: [-6.75, 0.1, 8], o: { r: 4, h: 3.5, skin: 'metal', plates: 'wood', mouth: 'sign' } },
    { p: 'civ_palm', at: [10.5, 0.1, 10.5], o: { h: 7.5, r: 3.25 } },
    { p: 'civ_palm', at: [8, 0.1, 11.75], o: { h: 5.5, r: 2.5, lean: 1.5 } },
    { p: 'parasol', at: [-10.25, 0.1, -3.5], o: { r: 2 } },
    { p: 'zoo_beachball', at: [-8.75, 0.1, -10.5], o: { r: 1.1 } },
    // A sandcastle.
    { p: 'zoo_mound', at: [2.75, 0.1, 10.5], o: { h: 1.75, r: 0.9, n: 4 } },
    { p: 'civ_flag', at: [2.75, 1.75, 10.5], o: { h: 2, w: 0.75, skin: 'awning' } },
    { p: 'zoo_rock', at: [11.75, 0.05, -11.5], o: { r: 1.5, h: 1, look: 3 } },
    { p: 'zoo_rock', at: [-12, 0.05, 1.5], o: { r: 1, h: 0.75, look: 6 } },
  ],
};
export default recipe;
