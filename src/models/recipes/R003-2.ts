import type { Recipe } from '../kit/recipe';

/** The pile of rooms: every time the family grew, another room went on top, each a little to one side. */
const recipe: Recipe = {
  v: 1,
  id: 'R003-2',
  name: 'Pile of rooms',
  w: 8,
  d: 16,
  paint: {
    wall: 'rose',
    wall_alt: 'cream',
    roof: 'slate',
    accent: 'brick',
    door: 'teal',
    awning: 'red',
    sign: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 16 } },
    { p: 'ground', at: [-1.5, 0, -5.9], o: { w: 1.25, d: 4.25, of: 'paving', layer: 1 } },
    { p: 'hedge', at: [1.75, 0, -7.55], o: { w: 4, d: 0.75, h: 0.75 } },

    // Three rooms, one on another (none of bare wood, which keeps its colour in every paint).
    { p: 'block', at: [0, 0, 0.25], o: { w: 6.25, d: 7.75, h: 3, skin: 'wall_alt', top: 'paving' } },
    { p: 'band', at: [0, 2.8, 0.25], o: { w: 6.25, d: 7.75, style: 'cornice', h: 0.35, out: 0.2 } },
    { p: 'block', at: [-0.65, 3, -0.4], o: { w: 5, d: 5.75, h: 2.75, top: 'paving' } },
    { p: 'band', at: [-0.65, 5.55, -0.4], o: { w: 5, d: 5.75, style: 'cornice', h: 0.35, out: 0.2 } },
    { p: 'block', at: [-0.15, 5.75, 0], o: { w: 3.75, d: 3.75, h: 1.75, skin: 'wall_alt' } },
    {
      p: 'house_roof',
      at: [-0.15, 7.5, 0],
      o: { w: 3.75, d: 3.75, rise: 2.25, eave: 0.35, courses: 2, ends: 'wall_alt' },
    },

    // The front.
    { p: 'door', at: [-1.5, 0.1, -3.625], o: { w: 1.25, h: 2.25 } },
    { p: 'awning', at: [-1.5, 2.75, -3.625], o: { w: 1.75, out: 0.75, drop: 0.35, stripes: 3, edge: 0.2 } },
    { p: 'window', at: [1.25, 0.95, -3.625], o: { w: 2, h: 1.25, bars: 'grid' } },
    { p: 'window', at: [-0.65, 3.65, -3.275], o: { w: 1.25, h: 1.5 }, row: [2, 2.25] },
    { p: 'flower_box', at: [-0.65, 3.3, -3.275], o: { w: 1.5, flowers: 'awning' }, row: [2, 2.25] },
    { p: 'window', at: [-0.15, 6.4, -1.875], o: { w: 1.25, h: 1.25, bars: 'cross' } },

    // The sides and the back; the washing dries on the roof.
    { p: 'window', at: [3.125, 0.8, 0.25], turn: 6, o: { w: 1.25, h: 1.5 }, row: [2, 3.5] },
    { p: 'window', at: [1.85, 3.65, -0.4], turn: 6, o: { w: 1.25, h: 1.5 }, row: [2, 2.5] },
    { p: 'window', at: [-3.125, 0.8, 0.25], turn: 2, o: { w: 1.25, h: 1.5 }, row: [2, 3.5] },
    { p: 'window', at: [-3.15, 3.65, -0.4], turn: 2, o: { w: 1.25, h: 1.5 }, row: [2, 2.5] },
    { p: 'door', at: [1.25, 0.1, 4.125], turn: 4, o: { w: 1.25, h: 2.25, glass: 'full' } },
    {
      p: 'awning',
      at: [1.25, 2.75, 4.125],
      turn: 4,
      o: { w: 2.25, out: 1, drop: 0.35, stripes: 3, edge: 0.2 },
    },
    { p: 'window', at: [-1.35, 0.95, 4.125], turn: 4, o: { w: 2, h: 1.25, bars: 'grid' } },
    { p: 'flower_box', at: [-1.35, 0.6, 4.125], turn: 4, o: { w: 2.25, flowers: 'awning' } },
    { p: 'window', at: [-0.15, 6.4, 1.875], turn: 4, o: { w: 1.25, h: 1.25, bars: 'cross' } },
    { p: 'flower_box', at: [-0.65, 3.3, 2.475], turn: 4, o: { w: 1.5, flowers: 'awning' }, row: [2, 2.25] },
    { p: 'flower_bed', at: [2, 0, 7.3], o: { w: 3, d: 0.75 } },
    { p: 'washing', at: [2.55, 3, 0.4], turn: 2, o: { w: 4, h: 1.5, n: 4 } },
    { p: 'window', at: [-0.65, 3.65, 2.475], turn: 4, o: { w: 1.25, h: 1.5 }, row: [2, 2.25] },
    { p: 'tree_spot', at: [-2, 0, 6.5] },
  ],
};
export default recipe;
