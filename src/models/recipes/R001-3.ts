import type { Recipe } from '../kit/recipe';

/** The tent cottage: a steep roof right down to the ground, like a tent pitched for good, its front all glass. */
const recipe: Recipe = {
  v: 1,
  id: 'R001-3',
  name: 'Tent cottage',
  w: 8,
  d: 16,
  paint: {
    wall: 'apricot',
    wall_alt: 'cream',
    roof: 'pine',
    accent: 'brick',
    door: 'navy',
    wood: 'oak',
    awning: 'red',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 16 } },
    { p: 'ground', at: [0, 0, -6.75], o: { w: 1.25, d: 2.5, of: 'paving', layer: 1 } },

    // The tent on its deck.
    { p: 'block', at: [0, 0, -0.25], o: { w: 6.5, d: 9.5, h: 0.35, skin: 'wood' } },
    {
      p: 'house_roof',
      at: [0, 0.35, 0.75],
      o: { w: 6.25, d: 6.75, rise: 5.75, eave: 0, verge: 0.5, courses: 4 },
    },
    { p: 'chimney', at: [-0.9, 4, 2.25], o: { w: 0.75, d: 0.75, h: 3 } },

    // The front.
    { p: 'door', at: [0, 0.35, -2.625], o: { w: 1.25, h: 2.25, glass: 'full' } },
    { p: 'window', at: [1.45, 0.95, -2.625], o: { w: 1, h: 1.25 } },
    { p: 'window', at: [-1.45, 0.95, -2.625], o: { w: 1, h: 1.25 } },
    { p: 'gable_window', at: [0, 2.85, -2.625], o: { w: 2.75, h: 2.5, bars: 1 } },
    { p: 'stairs', at: [0, 0, -5], o: { w: 1.75, n: 1, rise: 0.25, skin: 'wood' } },
    { p: 'planter', at: [2.6, 0.35, -4.4], o: { w: 1, d: 0.75, h: 0.5, skin: 'accent', of: 'awning' } },
    { p: 'planter', at: [-2.6, 0.35, -4.4], o: { w: 1, d: 0.75, h: 0.5, skin: 'accent', of: 'awning' } },

    // A window in each slope, and the back.
    { p: 'dormer', at: [2.9, 1.1, 0.75], turn: 6, o: { w: 1.75, h: 1.5, d: 1.75, skin: 'wall' } },
    { p: 'dormer', at: [-2.9, 1.1, 0], turn: 2, o: { w: 1.75, h: 1.5, d: 1.75, skin: 'wall' } },
    { p: 'door', at: [0, 0.35, 4.125], turn: 4, o: { w: 1.25, h: 2.25, glass: 'full' } },
    { p: 'window', at: [0, 0.95, 4.125], turn: 4, o: { w: 1, h: 1.25 }, row: [2, 2.9] },
    {
      p: 'planter',
      at: [0, 0.35, 4.5],
      turn: 4,
      o: { w: 1, d: 0.5, h: 0.4, skin: 'accent', of: 'awning' },
      row: [2, 2.9],
    },
    { p: 'washing', at: [-1.4, 0, 6.4], o: { w: 3.5, n: 4 } },
    { p: 'gable_window', at: [0, 2.85, 4.125], turn: 4, o: { w: 2.75, h: 2.5, bars: 1 } },
    { p: 'hedge', at: [3.6, 0, 1.5], turn: 2, o: { w: 9, d: 0.5, h: 0.75 } },
    { p: 'hedge', at: [-3.6, 0, 1.5], turn: 2, o: { w: 9, d: 0.5, h: 0.75 } },
    { p: 'tree_spot', at: [1.75, 0, 6.5] },
  ],
};
export default recipe;
