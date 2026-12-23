import type { Recipe } from '../../kit/recipe';

/** The drum battery: two pop guns point at the sky from the skin of a toy drum, its sticks leaning on it. */
const recipe: Recipe = {
  v: 1,
  id: 'antiair',
  name: 'Drum battery',
  w: 16,
  d: 16,
  paint: {
    wall: 'ivory',
    wall_alt: 'drill',
    accent: 'olive',
    awning: 'red',
    sign: 'sunflower',
    door: 'tomato',
    metal: 'gunmetal',
    wood: 'larch',
  },
  pieces: [
    { p: 'ground', at: [0, 0, 0], o: { w: 16, d: 16, of: 'grass' } },
    { p: 'ground', at: [-1.25, 0, -6.25], o: { w: 8, d: 3.5, of: 'paving', layer: 1 } },
    { p: 'war_drum', at: [-1, 0.05, 1.25], o: { r: 5.5, h: 3.75 } },
    { p: 'war_popgun', at: [-1, 3.5, 1.5], turn: 7, o: { n: 2, l: 6, r: 0.65, pitch: 'high' } },
    { p: 'war_sticks', at: [-1, 0.05, -4.5], o: { l: 5.5, h: 3 } },
    { p: 'war_sentry', at: [5.75, 0.05, -5.5], o: { w: 2, h: 4 } },
    { p: 'civ_flag', at: [6.75, 0.05, 6.75], o: { h: 7, w: 2 } },
  ],
};
export default recipe;
