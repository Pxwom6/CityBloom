import type { Recipe } from '../kit/recipe';

/** A slow white twist: every storey turned a little further than the last, a quarter of a turn from foot to crown. */
const recipe: Recipe = {
  v: 1,
  id: 'R223',
  name: 'Slow white twist',
  w: 24,
  d: 32,
  paint: { wall: 'white', accent: 'sunflower', awning: 'blue', door: 'navy', sign: 'yellow' },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 24, d: 32, of: 'grass' } },
    { p: 'ground', at: [0, 0, 0], o: { w: 23, d: 23, of: 'paving', layer: 1 } },
    { p: 'ground', at: [0, 0, -13.5], o: { w: 8, d: 5, of: 'paving', layer: 1 } },

    // A round hall, all glass.
    {
      p: 'tow_floors',
      at: [0, 0, 0],
      o: {
        w: 21,
        d: 21,
        plan: 'tube',
        sides: 12,
        floors: 1,
        storey: 5,
        win: 4,
        high: 3.25,
        sill: 0.75,
        skin: 'trim',
        frame: 'none',
        bars: 'middle',
        on: 'not_front',
        cornice: 0.8,
        edge: 'hedge',
      },
    },
    {
      p: 'shopfront',
      at: [0, 0.1, -10.15],
      o: { w: 4.5, h: 3.5, panes: 2, door: 'middle', base: 0.25, skin: 'door' },
    },
    { p: 'canopy', at: [0, 3.75, -10.15], o: { w: 6, out: 3, h: 0.5, posts: 2, tall: 3.75, skin: 'accent' } },

    {
      p: 'tow_twist',
      at: [0, 5, 0],
      o: { w: 14.75, d: 14.75, r: 0, floors: 21, storey: 3.25, turn: 90, panes: 3 },
    },

    // A garden on the last floor.
    { p: 'green_edge', at: [0, 73.25, 0], turn: 1, o: { w: 14.25, d: 14.25, h: 0.75, wide: 0.75 } },
    { p: 'topiary', at: [0, 73.25, 2.5], o: { shape: 'ball', r: 1.75, h: 4.5, box: false } },
    { p: 'topiary', at: [2.5, 73.25, -1.5], o: { shape: 'ball', r: 1.25, h: 3.25, box: false } },
    { p: 'topiary', at: [-2.5, 73.25, -1], o: { shape: 'ball', r: 1.5, h: 3.75, box: false } },

    { p: 'planter', at: [0, 0, -14], o: { w: 1.5, d: 3, h: 0.5, tall: 0.5, skin: 'trim' }, row: [2, 9.5] },
    { p: 'tree_spot', at: [9.75, 0, -13.75] },
    { p: 'tree_spot', at: [-9.75, 0, -13.75] },
    { p: 'tree_spot', at: [9.75, 0, 13.75] },
    { p: 'tree_spot', at: [-9.75, 0, 13.75] },
    { p: 'tree_spot', at: [0, 0, 14] },
  ],
};
export default recipe;
