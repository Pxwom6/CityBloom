import type { Recipe } from '../kit/recipe';

/** The lookout-tower villa: arches along the front, a terrace on top of them, and a square tower with a view. */
const recipe: Recipe = {
  v: 1,
  id: 'R023-2',
  name: 'Lookout-tower villa',
  w: 8,
  d: 16,
  paint: {
    wall: 'ivory',
    wall_alt: 'ivory',
    roof: 'terracotta',
    accent: 'concrete',
    door: 'walnut',
    wood: 'walnut',
    awning: 'blue',
    sign: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 16 } },
    { p: 'ground', at: [0, 0, -5.9], o: { w: 1.5, d: 4.25, of: 'paving', layer: 1 } },
    { p: 'hedge', at: [2.6, 0, -7.55], o: { w: 2.5, d: 0.75, h: 0.75 } },
    { p: 'hedge', at: [-2.6, 0, -7.55], o: { w: 2.5, d: 0.75, h: 0.75 } },
    { p: 'topiary', at: [2.9, 0, -5], o: { r: 0.45, h: 2.25 } },
    { p: 'topiary', at: [-2.9, 0, -5], o: { r: 0.45, h: 2.25 } },

    // The house, its arches and the terrace on top.
    { p: 'block', at: [0, 0, 0.75], o: { w: 6.25, d: 6, h: 5.5 } },
    { p: 'hat_roof', at: [0, 5.5, 0.75], o: { w: 6.25, d: 6, rise: 1.5, eave: 0.6, courses: 2 } },
    { p: 'arcade', at: [0, 0, -2.25], o: { w: 6.25, h: 3, out: 1.75, n: 3, pier: 0.4 } },
    { p: 'low_wall', at: [0, 3, -3.8], o: { w: 6.25, h: 0.75, skin: 'wall' } },
    { p: 'low_wall', at: [2.95, 3, -3], turn: 2, o: { w: 1.5, h: 0.75, skin: 'wall' } },
    { p: 'low_wall', at: [-2.95, 3, -3], turn: 2, o: { w: 1.5, h: 0.75, skin: 'wall' } },
    { p: 'door', at: [0, 0.1, -2.25], o: { w: 1.5, h: 2.5, top: 'round' } },
    { p: 'window', at: [0, 0.9, -2.25], o: { w: 1.25, h: 1.5 }, row: [2, 3.8] },
    { p: 'door', at: [0, 3.05, -2.25], o: { w: 1.25, h: 2.1, glass: 'full' } },
    { p: 'window', at: [0, 3.65, -2.25], o: { w: 1.25, h: 1.5, shutters: true }, row: [2, 3.9] },

    // The tower.
    { p: 'block', at: [-1.4, 5.5, 1.9], o: { w: 3, d: 3, h: 3.75 } },
    { p: 'hat_roof', at: [-1.4, 9.25, 1.9], o: { w: 3, d: 3, rise: 1.25, eave: 0.5, courses: 2 } },
    { p: 'window', at: [-1.4, 7.25, 0.4], o: { w: 0.75, h: 1.5, top: 'round' }, row: [2, 1.15] },
    { p: 'window', at: [0.1, 7.25, 1.9], turn: 6, o: { w: 0.75, h: 1.5, top: 'round' }, row: [2, 1.15] },
    { p: 'window', at: [-2.9, 7.25, 1.9], turn: 2, o: { w: 0.75, h: 1.5, top: 'round' }, row: [2, 1.15] },
    { p: 'window', at: [-1.4, 7.25, 3.4], turn: 4, o: { w: 0.75, h: 1.5, top: 'round' }, row: [2, 1.15] },

    { p: 'window', at: [3.125, 0.9, 0.75], turn: 6, o: { w: 1.25, h: 1.5 }, row: [2, 2.75], up: [2, 2.75] },
    { p: 'window', at: [-3.125, 0.9, 0.75], turn: 2, o: { w: 1.25, h: 1.5 }, row: [2, 2.75], up: [2, 2.75] },
    { p: 'door', at: [0, 0.1, 3.75], turn: 4, o: { w: 2, h: 2.5, leaves: 2, glass: 'full' } },
    { p: 'ground', at: [0, 0, 6.1], o: { w: 5.5, d: 3, of: 'paving', layer: 1 } },
    { p: 'ground', at: [0, 0, 6.1], o: { w: 4.5, d: 2, of: 'water', layer: 2 } },
    { p: 'tree_spot', at: [-3.2, 0, 7.2] },
  ],
};
export default recipe;
