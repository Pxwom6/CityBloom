import type { Recipe } from '../kit/recipe';

/** The upturned boat: an old fishing boat turned over for a roof, its bow over the front door. */
const recipe: Recipe = {
  v: 1,
  id: 'R002-3',
  name: 'Upturned boat',
  w: 8,
  d: 16,
  paint: {
    wall: 'ivory',
    wall_alt: 'cream',
    roof: 'terracotta',
    accent: 'tomato',
    door: 'sunflower',
    wood: 'walnut',
    awning: 'red',
    sign: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 16 } },
    { p: 'ground', at: [0, 0, -6.5], o: { w: 1.5, d: 3, of: 'paving', layer: 1 } },

    { p: 'block', at: [0, 0, 1.35], o: { w: 5, d: 7.75, h: 3 } },
    { p: 'boat_roof', at: [0, 3, 0.75], o: { w: 6.25, d: 10, h: 3.25, bow: 2.25, stern: 0.25 } },
    { p: 'chimney', at: [1, 4.5, 2.75], o: { w: 0.75, d: 0.75, h: 3 } },

    { p: 'block', at: [0, 0, -3.85], o: { w: 4, d: 2.75, h: 0.25, skin: 'wood' } },
    { p: 'pillars', at: [0, 0.25, -4.5], o: { w: 2.25, n: 2, h: 2.75, style: 'post', skin: 'wood' } },
    { p: 'door', at: [0, 0.25, -2.525], o: { w: 1.5, h: 2.5, top: 'round' } },
    { p: 'round_window', at: [1.7, 1.75, -2.525], o: { r: 0.6 } },
    { p: 'round_window', at: [-1.7, 1.75, -2.525], o: { r: 0.6 } },
    { p: 'round_window', at: [2.5, 1.75, 1.35], turn: 6, o: { r: 0.6 }, row: [3, 2.5] },
    { p: 'round_window', at: [-2.5, 1.75, 1.35], turn: 2, o: { r: 0.6 }, row: [3, 2.5] },
    { p: 'door', at: [-1, 0.1, 5.225], turn: 4, o: { w: 1.25, h: 2.25, glass: 'none' } },
    { p: 'window', at: [1, 1, 5.225], turn: 4, o: { w: 1.25, h: 1.25 } },
    { p: 'round_window', at: [0, 4.25, 6], turn: 4, o: { r: 0.6 } },

    { p: 'barrels', at: [2.6, 0, -4], o: { n: 2, skin: 'awning' } },
    { p: 'crates', at: [-3, 0, -4.25], o: { n: 3, size: 0.75, skin: 'wood' } },
    { p: 'washing', at: [0.75, 0, 7.1], o: { w: 4.5, n: 5 } },
    { p: 'tree_spot', at: [-3, 0, 7] },
  ],
};
export default recipe;
