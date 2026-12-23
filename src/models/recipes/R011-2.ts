import type { Recipe } from '../kit/recipe';

/** The toadstool cottage: a round white stem to live in under a great spotted cap, and a little one behind for the bikes. */
const recipe: Recipe = {
  v: 1,
  id: 'R011-2',
  name: 'Toadstool cottage',
  w: 8,
  d: 16,
  paint: {
    wall: 'ivory',
    wall_alt: 'cream',
    roof: 'terracotta',
    accent: 'poppy',
    door: 'teal',
    wood: 'oak',
    awning: 'red',
    sign: 'yellow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 8, d: 16 } },
    { p: 'ground', at: [0, 0, -5.5], o: { w: 1.5, d: 5, of: 'paving', layer: 1 } },
    { p: 'hedge', at: [2.4, 0, -7.55], o: { w: 2.75, d: 0.75, h: 0.75 } },
    { p: 'hedge', at: [-2.4, 0, -7.55], o: { w: 2.75, d: 0.75, h: 0.75 } },
    { p: 'again_toadstool', at: [0, 0, -1.25], o: { r: 2.3, h: 3, cap: 3.75, rise: 3.5, top: 'accent' } },
    { p: 'door', at: [0, 0.1, -3.55], o: { w: 1.5, h: 2.5, top: 'round' } },
    { p: 'door', at: [0, 0.1, 1.05], turn: 4, o: { w: 1.25, h: 2.25 } },
    { p: 'again_toadstool', at: [1.9, 0, 5], o: { r: 0.9, h: 1.75, cap: 1.75, rise: 1.5, top: 'accent' } },
    { p: 'flower_bed', at: [-2.6, 0, -5.6], o: { w: 1.5, d: 1.5 } },
    { p: 'tree_spot', at: [-2.4, 0, 6] },
  ],
};
export default recipe;
