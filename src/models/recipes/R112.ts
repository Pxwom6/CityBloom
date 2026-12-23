import type { Recipe } from '../kit/recipe';

/** The warehouse lofts: a broad brick gable with loading doors up its middle, and somebody's sofa on its way up by the old hoist. */
const recipe: Recipe = {
  v: 1,
  id: 'R112',
  name: 'Warehouse lofts',
  w: 16,
  d: 24,
  paint: {
    wall: 'brick',
    wall_alt: 'cream',
    roof: 'slate',
    accent: 'pine',
    door: 'pine',
    awning: 'red',
    sign: 'yellow',
    metal: 'gunmetal',
    wood: 'oak',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24, of: 'paving' } },
    { p: 'ground', at: [0, 0, 9.5], o: { w: 15.5, d: 4.5, layer: 1 } },

    { p: 'block', at: [0, 0, -0.5], o: { w: 14.5, d: 15, h: 10.5 } },
    {
      p: 'flat_cornice',
      at: [0, 3.35, -8],
      o: { w: 14.5, h: 0.35, out: 0.2, style: 'line', skin: 'wall_alt' },
    },
    {
      p: 'house_roof',
      at: [0, 10.5, -0.5],
      o: { w: 14.5, d: 15, rise: 5, eave: 0.3, verge: 0.4, courses: 4, thick: 0.35 },
    },
    { p: 'pier', at: [0, 0, -8], o: { w: 0.75, h: 10.75, out: 0.3 }, row: [2, 13.75] },
    { p: 'pier', at: [0, 0, -8], o: { w: 0.5, h: 12.5, out: 0.3 }, row: [2, 4] },

    // The hoist's cabin under the point of the gable, and what hangs from it.
    { p: 'block', at: [0, 11.75, -8.4], o: { w: 3, d: 2.75, h: 2.75, skin: 'wood' } },
    {
      p: 'house_roof',
      at: [0, 14.5, -8.2],
      o: { w: 3, d: 3.25, rise: 1.5, eave: 0.3, verge: 0.3, courses: 0, ends: 'wood' },
    },
    { p: 'window', at: [0, 12.35, -9.8], o: { w: 1.25, h: 1.5, bars: 'cross' } },
    { p: 'flat_hoist', at: [0, 11.6, -9.4], o: { out: 1.25, drop: 4, load: 'sofa', colour: 'awning' } },

    // The loading doors are glass now, with a rail across.
    { p: 'flat_balcony', at: [0, 4, -8], o: { w: 2.75, out: 0.75, front: 'bars', doors: 'glass doors' } },
    { p: 'window', at: [0, 7.6, -8], o: { w: 2.25, h: 2.4, bars: 'grid' } },
    { p: 'barn_door', at: [0, 0.1, -8], o: { w: 2.75, h: 2.75 } },

    { p: 'window', at: [4.4, 0.6, -8], o: { w: 1.75, h: 2.25, top: 'arch', bars: 'grid' }, row: [2, 2.6] },
    { p: 'window', at: [-4.4, 0.6, -8], o: { w: 1.75, h: 2.25, top: 'arch', bars: 'grid' }, row: [2, 2.6] },
    {
      p: 'window',
      at: [4.4, 4.2, -8],
      o: { w: 1.75, h: 2.1, top: 'arch', bars: 'cross' },
      row: [2, 2.6],
      up: [2, 3.3],
    },
    {
      p: 'window',
      at: [-4.4, 4.2, -8],
      o: { w: 1.75, h: 2.1, top: 'arch', bars: 'cross' },
      row: [2, 2.6],
      up: [2, 3.3],
    },
    { p: 'window', at: [0, 11.1, -8], o: { w: 1.25, h: 1.6, top: 'arch' }, row: [2, 6.5] },

    {
      p: 'window',
      at: [7.25, 1, -0.5],
      turn: 6,
      o: { w: 1.75, h: 1.75, frame: 'flat' },
      row: [3, 4.5],
      up: [3, 3.3],
    },
    {
      p: 'window',
      at: [-7.25, 1, -0.5],
      turn: 2,
      o: { w: 1.75, h: 1.75, frame: 'flat' },
      row: [3, 4.5],
      up: [3, 3.3],
    },
    {
      p: 'window',
      at: [0, 1, 7],
      turn: 4,
      o: { w: 1.75, h: 1.75, frame: 'thin' },
      row: [4, 3.4],
      up: [3, 3.3],
    },
    { p: 'crates', at: [-5, 0, -9.75], o: { n: 3, size: 1 } },
    { p: 'barrels', at: [5, 0, -9.75], o: { n: 3 } },
    { p: 'tree_spot', at: [-5, 0, 9.5] },
    { p: 'tree_spot', at: [4.5, 0, 9.75] },
  ],
};
export default recipe;
