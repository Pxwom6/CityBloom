import type { Recipe } from '../../kit/recipe';

/** The toadstool burrow: a round red door in a grassy hump, and a great toadstool growing out of the top of it. */
const recipe: Recipe = {
  v: 1,
  id: 'shelter',
  name: 'Toadstool burrow',
  w: 16,
  d: 16,
  paint: {
    wall: 'ivory',
    wall_alt: 'drill',
    accent: 'olive',
    awning: 'red',
    sign: 'sunflower',
    door: 'olive',
    metal: 'gunmetal',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'grass' } },
    { p: 'ground', at: [0, 0, -6.75], o: { w: 3, d: 2.5, of: 'paving', layer: 1 } },
    { p: 'war_hump', at: [0, 0, 0.75], o: { w: 14, d: 13, h: 3.25, top: 6 } },
    { p: 'war_toadstool', at: [0, 3, 1.25], o: { r: 4, h: 4.25 } },
    { p: 'war_burrow', at: [0, 0.05, -5.5], o: { r: 1.5, d: 4 } },
    { p: 'war_toadstool', at: [5.25, 0.5, -3.75], o: { r: 1.25, h: 2 } },
  ],
};
export default recipe;
