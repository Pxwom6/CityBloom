import type { Recipe } from '../kit/recipe';

/** The pocket castle: battlements, two pointed towers, a moat and a bridge, for one family and probably a dog. */
const recipe: Recipe = {
  v: 1,
  id: 'R023',
  name: 'Pocket castle',
  w: 16,
  d: 24,
  paint: {
    wall: 'ivory',
    wall_alt: 'ivory',
    roof: 'plum',
    accent: 'concrete',
    door: 'walnut',
    wood: 'walnut',
    awning: 'red',
    sign: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 24 } },
    { p: 'ground', at: [0, 0, -7.4], o: { w: 15, d: 2.5, of: 'water', layer: 1 } },
    { p: 'ground', at: [0, 0, -10.4], o: { w: 2, d: 3.25, of: 'paving', layer: 1 } },
    { p: 'block', at: [0, 0, -7.1], o: { w: 2.25, d: 4, h: 0.35, skin: 'wood' } },

    // The keep.
    { p: 'block', at: [0, 0, 0.25], o: { w: 8, d: 7.5, h: 6 } },
    { p: 'battlements', at: [0, 6, 0.25], o: { w: 8, d: 7.5, apart: 2.75, h: 0.35, tooth: 0.7 } },
    { p: 'door', at: [0, 0.35, -3.5], o: { w: 2.25, h: 3, top: 'round', leaves: 2, glass: 'none' } },
    { p: 'window', at: [0, 4, -3.5], o: { w: 1.25, h: 1.5, top: 'round' }, row: [3, 1.75] },
    { p: 'window', at: [0, 1, 4], turn: 4, o: { w: 1.25, h: 1.75, top: 'round' }, row: [2, 4.5] },
    { p: 'door', at: [0, 0.1, 4], turn: 4, o: { w: 2, h: 2.5, leaves: 2, glass: 'full' } },
    { p: 'window', at: [4, 1.25, 1.25], turn: 6, o: { w: 1.25, h: 1.5 }, row: [2, 2.75], up: [2, 2.75] },
    { p: 'window', at: [-4, 1.25, 1.25], turn: 2, o: { w: 1.25, h: 1.5 }, row: [2, 2.75], up: [2, 2.75] },

    // Two towers at the front, and one behind that is taller.
    { p: 'turret', at: [4.25, 0, -3.25], o: { r: 1.6, h: 7.5, skin: 'wall' } },
    { p: 'turret', at: [-4.25, 0, -3.25], o: { r: 1.6, h: 7.5, skin: 'wall' } },
    {
      p: 'hat_roof',
      at: [4.25, 7.5, -3.25],
      o: { w: 3.5, d: 3.5, corner: 'cut', r: 1, rise: 3.5, eave: 0.35, courses: 2 },
    },
    {
      p: 'hat_roof',
      at: [-4.25, 7.5, -3.25],
      o: { w: 3.5, d: 3.5, corner: 'cut', r: 1, rise: 3.5, eave: 0.35, courses: 2 },
    },
    { p: 'window', at: [4.25, 1.5, -4.75], o: { w: 0.75, h: 1.5, top: 'round' }, up: [2, 3.25] },
    { p: 'window', at: [-4.25, 1.5, -4.75], o: { w: 0.75, h: 1.5, top: 'round' }, up: [2, 3.25] },
    { p: 'turret', at: [2.25, 6, 2.25], o: { r: 1.25, h: 3.5, skin: 'wall' } },
    {
      p: 'hat_roof',
      at: [2.25, 9.5, 2.25],
      o: { w: 2.5, d: 2.5, corner: 'cut', r: 0.75, rise: 2.75, eave: 0.3, courses: 0 },
    },

    { p: 'pennant', at: [2.25, 12.15, 2.25], o: { h: 2 } },
    { p: 'topiary', at: [2, 0, -11], o: { r: 0.6, h: 2 } },
    { p: 'topiary', at: [-2, 0, -11], o: { r: 0.6, h: 2 } },
    { p: 'hedge', at: [5.4, 0, -11.4], o: { w: 4.75, d: 0.75, h: 1 } },
    { p: 'hedge', at: [-5.4, 0, -11.4], o: { w: 4.75, d: 0.75, h: 1 } },
    { p: 'tree_spot', at: [5.25, 0, 9] },
    { p: 'tree_spot', at: [-5, 0, 8] },
  ],
};
export default recipe;
