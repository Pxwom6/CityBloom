import type { Recipe } from '../kit/recipe';

/** The porch-all-round farmhouse: a tall house standing in the middle of a wide porch, as if in a full skirt. */
const recipe: Recipe = {
  v: 1,
  id: 'R012',
  name: 'Porch-all-round farmhouse',
  w: 16,
  d: 16,
  paint: {
    wall: 'honey',
    wall_alt: 'cream',
    roof: 'slate',
    accent: 'brick',
    door: 'tomato',
    wood: 'oak',
    awning: 'red',
    sign: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16 } },
    { p: 'ground', at: [0.5, 0, -6.4], o: { w: 1.75, d: 3.25, of: 'paving', layer: 1 } },
    { p: 'ground', at: [-6.5, 0, -2], o: { w: 2.5, d: 12, of: 'paving', layer: 1 } },
    { p: 'hedge', at: [4.75, 0, -7.55], o: { w: 6, d: 0.75, h: 0.75 } },
    { p: 'hedge', at: [-2.75, 0, -7.55], o: { w: 4, d: 0.75, h: 0.75 } },

    // The house, its roof and the porch’s roof all round it.
    { p: 'block', at: [0.5, 0, 0.75], o: { w: 7, d: 6, h: 6 } },
    { p: 'house_roof', at: [0.5, 6, 0.75], turn: 2, o: { w: 6, d: 7, rise: 2.75, eave: 0.4, courses: 3 } },
    { p: 'house_roof', at: [0.5, 6, -1.1], o: { w: 3.25, d: 2.75, rise: 2.25, eave: 0.3, courses: 2 } },
    { p: 'hat_roof', at: [0.5, 2.75, 0.75], o: { w: 7, d: 6, rise: 2.25, eave: 1.75, courses: 2 } },
    { p: 'chimney', at: [2.5, 7.25, 1.75], o: { w: 0.75, d: 1, h: 3 } },

    // The porch.
    { p: 'veranda', at: [0.5, 0, -2.25], o: { w: 10, out: 1.5, h: 2.5, posts: 6, roof: 'none' } },
    { p: 'stairs', at: [0.5, 0, -3.75], o: { w: 1.75, n: 1, rise: 0.25, skin: 'wood' } },
    { p: 'block', at: [-3.75, 0, 0.75], o: { w: 1.5, d: 6, h: 0.25, skin: 'wood' } },
    { p: 'block', at: [4.75, 0, 0.75], o: { w: 1.5, d: 6, h: 0.25, skin: 'wood' } },
    { p: 'pillars', at: [5.25, 0.25, 0.75], turn: 2, o: { w: 6, n: 3, h: 2.5, style: 'post' } },
    { p: 'pillars', at: [-4.25, 0.25, 0.75], turn: 2, o: { w: 6, n: 3, h: 2.5, style: 'post' } },

    { p: 'door', at: [0.5, 0.25, -2.25], o: { w: 1.25, h: 2.25, glass: 'full' } },
    { p: 'window', at: [2.75, 0.9, -2.25], o: { w: 1.25, h: 1.5 } },
    { p: 'window', at: [-1.75, 0.9, -2.25], o: { w: 1.25, h: 1.5 } },
    { p: 'window', at: [0.5, 4.2, -2.25], o: { w: 1.25, h: 1.5, bars: 'cross' }, row: [3, 2.25] },
    { p: 'round_window', at: [0.5, 6.75, -2.475], o: { r: 0.5, bars: 'none' } },
    { p: 'window', at: [4, 0.9, 0.75], turn: 6, o: { w: 1.25, h: 1.5 }, row: [2, 2.75], up: [2, 3.3] },
    { p: 'window', at: [-3, 0.9, 0.75], turn: 2, o: { w: 1.25, h: 1.5 }, row: [2, 2.75], up: [2, 3.3] },
    { p: 'window', at: [0.5, 4.2, 3.75], turn: 4, o: { w: 1.25, h: 1.5 }, row: [2, 3] },
    { p: 'door', at: [1.5, 0.1, 3.75], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'tree_spot', at: [5.5, 0, 6.75] },
  ],
};
export default recipe;
