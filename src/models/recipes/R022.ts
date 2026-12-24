import type { Recipe } from '../kit/recipe';

/** The stargazer’s house: a white villa with an observatory on its tower, the telescope already looking up. */
const recipe: Recipe = {
  v: 1,
  id: 'R022',
  name: 'Stargazer’s house',
  w: 16,
  d: 16,
  paint: {
    wall: 'white',
    wall_alt: 'white',
    roof: 'slate',
    accent: 'navy',
    door: 'navy',
    wood: 'walnut',
    metal: 'verdigris',
    awning: 'blue',
    sign: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16 } },
    { p: 'ground', at: [2.75, 0, -5.4], o: { w: 1.75, d: 5.25, of: 'paving', layer: 1 } },
    { p: 'hedge', at: [5.75, 0, -7.55], o: { w: 4, d: 0.75, h: 0.75 } },
    { p: 'hedge', at: [-0.9, 0, -7.55], o: { w: 5, d: 0.75, h: 0.75 } },

    // The tower and its dome.
    { p: 'turret', at: [-3.75, 0, -0.75], o: { r: 2.5, h: 7.25, skin: 'wall' } },
    { p: 'stargazer', at: [-3.75, 7.25, -0.75], o: { r: 2.5, drum: 0.5, sides: 8 } },
    { p: 'window', at: [-3.75, 1, -3.25], o: { w: 1.25, h: 2, top: 'arch' }, up: [2, 3.25] },
    { p: 'window', at: [-5.5, 4.25, -2.5], turn: 1, o: { w: 1.25, h: 2, top: 'arch' } },
    { p: 'window', at: [-2, 4.25, -2.5], turn: 7, o: { w: 1.25, h: 2, top: 'arch' } },
    { p: 'window', at: [-6.25, 4.25, -0.75], turn: 2, o: { w: 1.25, h: 2, top: 'arch' } },

    { p: 'window', at: [-3.75, 4.25, 1.75], turn: 4, o: { w: 1.25, h: 2, top: 'arch' } },

    // The house.
    { p: 'block', at: [2.75, 0, 0.75], o: { w: 8, d: 7, h: 5.75 } },
    { p: 'hat_roof', at: [2.75, 5.75, 0.75], o: { w: 8, d: 7, rise: 2.25, eave: 0.45, courses: 2 } },
    { p: 'chimney', at: [5.25, 6.25, 1.5], o: { w: 1, d: 1, h: 2.75, pots: 0, skin: 'trim' } },
    { p: 'pillars', at: [2.75, 0.25, -3.75], o: { w: 2.75, n: 2, r: 0.25, h: 2.75 } },
    { p: 'block', at: [2.75, 0, -3.4], o: { w: 3, d: 1.5, h: 0.25, skin: 'paving' } },
    { p: 'canopy', at: [2.75, 3, -2.75], o: { w: 3.25, out: 1.5, h: 0.45 } },
    { p: 'door', at: [2.75, 0.25, -2.75], o: { w: 1.75, h: 2.5, leaves: 2, glass: 'full' } },
    { p: 'window', at: [2.75, 0.9, -2.75], o: { w: 1.25, h: 1.75 }, row: [2, 5.25] },
    { p: 'window', at: [2.75, 3.75, -2.75], o: { w: 1.25, h: 1.5 }, row: [3, 2.6] },
    { p: 'window', at: [6.75, 0.9, 0.75], turn: 6, o: { w: 1.25, h: 1.75 }, row: [2, 3], up: [2, 2.85] },
    { p: 'window', at: [2.75, 3.75, 4.25], turn: 4, o: { w: 1.25, h: 1.5 }, row: [3, 2.5] },
    { p: 'door', at: [2.75, 0.1, 4.25], turn: 4, o: { w: 1.5, h: 2.5, glass: 'full' } },

    { p: 'ground', at: [-4, 0, 5.25], o: { w: 6, d: 4, of: 'paving', layer: 1 } },
    { p: 'ground', at: [-4, 0, 5.25], o: { w: 5, d: 3, of: 'water', layer: 2 } },
    { p: 'tree_spot', at: [5.75, 0, 6.75] },
  ],
};
export default recipe;
