import type { Recipe } from '../kit/recipe';

/** The little red barn: a family living under a barn’s roof, with a silver silo beside them and rows of cabbages. */
const recipe: Recipe = {
  v: 1,
  id: 'R002',
  name: 'Little red barn',
  w: 16,
  d: 16,
  paint: {
    wall: 'tomato',
    wall_alt: 'cream',
    roof: 'slate',
    accent: 'brick',
    door: 'tomato',
    wood: 'oak',
    metal: 'steel',
    sign: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16 } },
    { p: 'ground', at: [2, 0, -6], o: { w: 3, d: 4, of: 'paving', layer: 1 } },

    // The barn.
    { p: 'block', at: [2, 0, 0.5], o: { w: 7.5, d: 9, h: 3.25 } },
    { p: 'band', at: [2, 0, 0.5], o: { w: 7.5, d: 9, style: 'plinth', h: 0.5, out: 0.12, skin: 'accent' } },
    {
      p: 'house_roof',
      at: [2, 3.25, 0.5],
      o: { shape: 'barn', w: 7.5, d: 9, rise: 4.25, eave: 0.35, courses: 3 },
    },
    { p: 'barn_door', at: [2, 0.05, -4], o: { w: 2.75, h: 2.75 } },
    { p: 'barn_door', at: [2, 4.35, -4], o: { w: 1.5, h: 1.75, leaves: 1 } },
    { p: 'window', at: [4.6, 1, -4], o: { w: 1.25, h: 1.5, bars: 'cross' } },
    { p: 'window', at: [-0.6, 1, -4], o: { w: 1.25, h: 1.5, bars: 'cross' } },
    { p: 'window', at: [3.95, 4.1, -4], o: { w: 1, h: 1.25 } },
    { p: 'window', at: [0.05, 4.1, -4], o: { w: 1, h: 1.25 } },
    { p: 'window', at: [5.75, 1, 0.5], turn: 6, o: { w: 1.25, h: 1.5, bars: 'cross' }, row: [3, 2.75] },
    { p: 'window', at: [2, 1, 5], turn: 4, o: { w: 1.25, h: 1.5 }, row: [2, 3.5] },
    { p: 'window', at: [2, 4.1, 5], turn: 4, o: { w: 1.25, h: 1.5 } },
    { p: 'chimney', at: [3.75, 5, 3], o: { w: 0.75, d: 0.75, h: 3.25 } },

    // The kitchen at its side, the way in.
    { p: 'block', at: [-3.25, 0, 2], o: { w: 3, d: 5, h: 2.5, skin: 'wall_alt' } },
    {
      p: 'lean_roof',
      at: [-3.25, 2.5, 2],
      turn: 2,
      o: { w: 5, d: 3, rise: 1.25, eave: 0.35, courses: 2, gables: 'wall_alt' },
    },
    { p: 'door', at: [-3.4, 0.1, -0.5], o: { w: 1.25, h: 2.25 } },
    { p: 'window', at: [-4.75, 0.9, 2], turn: 2, o: { w: 1.25, h: 1.25 }, row: [2, 2.25] },
    { p: 'ground', at: [-3.4, 0, -4.25], o: { w: 1.25, d: 7.5, of: 'paving', layer: 1 } },

    // The silo and the garden.
    { p: 'tank', at: [-3, 0, 6.1], o: { r: 1.25, h: 6.5, lid: 'dome', hoops: 2, sides: 8, hoop: 'trim' } },
    { p: 'planter', at: [-6, 0, -5.5], o: { w: 2.5, d: 0.75, h: 0.25, tall: 0.25 }, row: [1, 0] },
    { p: 'planter', at: [-6, 0, -4], o: { w: 2.5, d: 0.75, h: 0.25, of: 'sign', tall: 0.25 } },
    { p: 'planter', at: [-6, 0, -2.5], o: { w: 2.5, d: 0.75, h: 0.25, tall: 0.25 } },
    { p: 'crates', at: [5.9, 0, -5.5], o: { n: 3, size: 0.75, skin: 'wood' } },
    { p: 'tree_spot', at: [5.5, 0, 7] },
  ],
};
export default recipe;
