import type { Recipe } from '../kit/recipe';
import { plot } from '../zooPlot';

/** A hot tub with oranges in it, a bath house, and nobody in a hurry. */
const recipe: Recipe = {
  v: 1,
  id: 'zoo_capybara',
  name: 'The hot tub',
  w: 32,
  d: 32,
  paint: {
    wall: 'cream',
    wall_alt: 'stone',
    roof: 'slate',
    accent: 'marigold',
    awning: 'blue',
    sign: 'yellow',
    wood: 'oak',
    metal: 'teal',
    trim: 'ivory',
    door: 'walnut',
  },
  pieces: [
    ...plot({ board: 'accent' }),
    {
      p: 'block',
      at: [3.5, 0, -0.5],
      o: { w: 14, d: 13, h: 0.25, skin: 'wood', top: 'wood', corner: 'cut', r: 2 },
    },
    { p: 'zoo_tub', at: [4, 0.2, -0.75], o: { r: 4.75, h: 0.9, n: 7 } },
    {
      p: 'civ_pond',
      at: [-8.5, 0.05, -5.5],
      o: { w: 7.5, d: 8, path: 0, pads: 4, sides: 14, wavy: 0.15, edge: 'wall_alt' },
    },
    // The bath house, a towel out to dry.
    { p: 'block', at: [-5.5, 0, 9.75], o: { w: 9, d: 5, h: 3 } },
    { p: 'timbers', at: [-5.5, 0, 7.25], o: { w: 9, h: 3, bays: 5, braces: 'none' } },
    { p: 'hip_roof', at: [-5.5, 3, 9.75], o: { w: 9, d: 5, style: 'bell', rise: 2.5, eave: 1 } },
    { p: 'zoo_doorway', at: [-5.5, 0.1, 7.2], o: { w: 1.75, h: 2.25, rim: 'accent' } },
    { p: 'window', at: [-5.5, 1, 7.2], o: { w: 1.25, h: 1.25, bars: 'grid' }, row: [2, 6] },
    { p: 'window', at: [-5.5, 1, 12.25], turn: 4, o: { w: 1.25, h: 1.25, bars: 'grid' }, row: [3, 2.5] },
    { p: 'smoke_stack', at: [-2.25, 3, 10.75], o: { r: 0.5, h: 3.5, base: 0, bands: 1, skin: 'wall_alt' } },
    { p: 'work_fruit_tree', at: [11, 0.05, 10.5], o: { r: 2, h: 4.5, n: 8 } },
    { p: 'work_fruit_tree', at: [6, 0.05, 11.25], o: { r: 1.75, h: 4, n: 7 } },
    { p: 'work_fruit_tree', at: [11.75, 0.05, -11], o: { r: 1.75, h: 4, n: 7 } },
    { p: 'zoo_bamboo', at: [-12, 0.05, 2.5], o: { n: 7, h: 4.5, r: 1.1, skin: 'hedge' } },
    { p: 'zoo_rock', at: [1.5, 0.05, 11.75], o: { r: 1, h: 0.75, look: 2 } },
    { p: 'civ_duck', at: [-8, 0.2, -4.5], turn: 1, o: { s: 1.5 } },
  ],
};
export default recipe;
