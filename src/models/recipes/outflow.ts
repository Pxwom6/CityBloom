import type { Recipe } from '../kit/recipe';

/** The bath run over: an old bath on golden feet, slime over its brim, that empties itself into the water behind. */
const recipe: Recipe = {
  v: 1,
  id: 'outflow',
  name: 'Bath run over',
  w: 12,
  d: 16,
  paint: {
    wall: 'stone',
    wall_alt: 'mist',
    roof: 'verdigris',
    accent: 'rust',
    metal: 'cocoa',
    door: 'crust',
    awning: 'slime',
    sign: 'sunflower',
    trim: 'snow',
  },
  pieces: [
    { p: 'ground', at: [0, 0, -3.5], o: { w: 12, d: 9, of: 'grass' } },
    { p: 'ground', at: [0, 0, 4.5], o: { w: 12, d: 7, of: 'paving' } },
    { p: 'again_bath', at: [0.25, 0.05, -2.75], o: { l: 9.75, w: 5.25, h: 4, reach: 8.5 } },
    {
      p: 'util_lodge',
      at: [-4, 0, 3.75],
      o: { w: 2.75, d: 2.75, h: 2.75, windows: 0, rise: 1.25, skin: 'wall', knob: 'none' },
    },
  ],
};
export default recipe;
