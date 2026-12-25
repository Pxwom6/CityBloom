import type { Recipe } from '../kit/recipe';
import { plot } from '../zooPlot';

/** Ant hills as tall as houses, hollow logs and a forest of giant toadstools and ferns. */
const recipe: Recipe = {
  v: 1,
  id: 'zoo_echidna',
  name: 'The great ant hills',
  w: 32,
  d: 32,
  paint: {
    wall: 'cream',
    wall_alt: 'stone',
    roof: 'pine',
    accent: 'apricot',
    awning: 'rust',
    sign: 'yellow',
    wood: 'oak',
    metal: 'meadow',
    trim: 'ivory',
    door: 'cocoa',
  },
  pieces: [
    ...plot({ h: 1 }),
    { p: 'zoo_patch', at: [-1, 0.05, 1], o: { w: 21, d: 19, h: 0.15, skin: 'accent', look: 2, sides: 16 } },
    { p: 'zoo_mound', at: [6.5, 0.1, 7.5], o: { h: 5.5, r: 2, n: 5, skin: 'awning' } },
    { p: 'zoo_mound', at: [-9, 0.1, -2.5], o: { h: 3.25, r: 1.25, n: 3, look: 4, skin: 'awning' } },
    { p: 'zoo_log', at: [-1.5, 0.1, 9], o: { l: 7, r: 1.25 } },
    { p: 'zoo_log', at: [8.5, 0.1, -5], turn: 1, o: { l: 5.5, r: 1 } },
    { p: 'zoo_log', at: [-4.5, 0.1, -9.5], turn: 7, o: { l: 4.5, r: 0.9 } },
    { p: 'zoo_dome', at: [-9.75, 0.1, 9.25], o: { r: 2.5, h: 2.25, skin: 'hedge', mouth: 'wood' } },
    {
      p: 'civ_pond',
      at: [2.25, 0.05, -10],
      o: { w: 5, d: 4, path: 0, pads: 2, sides: 12, edge: 'wall_alt' },
    },
    { p: 'zoo_gum', at: [11, 0.05, 0.5], o: { h: 8, look: 3 } },
    { p: 'work_sprout', at: [-12, 0.05, 3.75], o: { h: 2.5, leaf: 2 } },
    { p: 'work_sprout', at: [11.75, 0.05, -11.5], o: { h: 3, leaf: 2.25 } },
    { p: 'tree_spot', at: [-11.5, 0, -11.5] },
    { p: 'tree_spot', at: [11.75, 0, 12] },
  ],
};
export default recipe;
